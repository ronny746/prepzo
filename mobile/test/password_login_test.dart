import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_screenutil_plus/flutter_screenutil_plus.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lms/core/network/api_client.dart';
import 'package:lms/core/network/api_exception.dart';
import 'package:lms/core/storage/session_storage.dart';
import 'package:lms/features/authentication/data/models/auth_session.dart';
import 'package:lms/features/authentication/data/repositories/auth_repository.dart';
import 'package:lms/features/authentication/presentation/bloc/auth_bloc.dart';
import 'package:lms/features/authentication/presentation/forgot_password_screen.dart';
import 'package:lms/features/authentication/presentation/login_screen.dart';
import 'package:lms/routes/app_router.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Fake repository: canned answers, no network.
class _FakeAuthRepository extends AuthRepository {
  _FakeAuthRepository({
    required super.sessionStorage,
    this.passwordLoginEnabled = false,
  }) : super(apiClient: ApiClient());

  final bool passwordLoginEnabled;
  final List<String> resetCalls = [];
  final List<String> loginCalls = [];

  // Every login fails as "wrong credentials" so no dashboard is opened.
  @override
  Future<AuthSession> login({
    required String email,
    required String password,
    required String instituteId,
    String? role,
  }) async {
    loginCalls.add('$email/$password/$role');
    throw const ApiException('Invalid credentials', statusCode: 401);
  }

  @override
  Future<bool> isStudentPasswordLoginEnabled() async => passwordLoginEnabled;

  @override
  Future<String> requestPasswordResetOtp(String identifier) async =>
      '******1234';

  @override
  Future<void> resetPassword({
    required String identifier,
    required String otp,
    required String newPassword,
  }) async {
    resetCalls.add('$identifier/$otp/$newPassword');
  }
}

Future<_FakeAuthRepository> _repo({bool enabled = false}) async {
  SharedPreferences.setMockInitialValues({});
  final storage = await SessionStorage.create();
  return _FakeAuthRepository(
    sessionStorage: storage,
    passwordLoginEnabled: enabled,
  );
}

/// Small phone (320 dp wide) with large text, like the overflow checks
/// elsewhere in this app.
Future<void> _pump(
  WidgetTester tester,
  AuthRepository repository,
  Widget home,
) async {
  tester.view.physicalSize = const Size(320 * 3, 640 * 3);
  tester.view.devicePixelRatio = 3;
  addTearDown(tester.view.reset);

  await tester.pumpWidget(
    RepositoryProvider<AuthRepository>.value(
      value: repository,
      child: BlocProvider(
        create: (_) => AuthBloc(authRepository: repository),
        child: ScreenUtilPlusInit(
          designSize: const Size(375, 812),
          minTextAdapt: true,
          splitScreenMode: true,
          builder: (context, child) => MaterialApp(
            onGenerateRoute: AppRouter.onGenerateRoute,
            builder: (context, child) => MediaQuery(
              data: MediaQuery.of(
                context,
              ).copyWith(textScaler: const TextScaler.linear(1.3)),
              child: child!,
            ),
            home: home,
          ),
        ),
      ),
    ),
  );
  await tester.pumpAndSettle();
}

void main() {
  group('Login screen password option', () {
    testWidgets('is hidden when the setting is off', (tester) async {
      final repository = await _repo(enabled: false);
      await _pump(tester, repository, const LoginScreen());

      expect(find.text('Get OTP'), findsOneWidget);
      expect(find.text('Login with Roll No & Password'), findsNothing);
      expect(tester.takeException(), isNull);
    });

    testWidgets('is shown when the setting is on and opens the form', (
      tester,
    ) async {
      final repository = await _repo(enabled: true);
      await _pump(tester, repository, const LoginScreen());

      expect(find.text('Get OTP'), findsOneWidget);
      final toggle = find.text('Login with Roll No & Password');
      expect(toggle, findsOneWidget);

      await tester.ensureVisible(toggle);
      await tester.tap(toggle);
      await tester.pumpAndSettle();

      expect(find.text('ROLL NO OR MOBILE NUMBER'), findsOneWidget);
      expect(find.text('PASSWORD'), findsOneWidget);
      expect(find.text('Login'), findsOneWidget);
      expect(find.text('Forgot password?'), findsOneWidget);
      expect(
        find.text('First time? Tap Forgot password to set one.'),
        findsOneWidget,
      );
      expect(find.text('Login with mobile OTP'), findsOneWidget);
      expect(tester.takeException(), isNull);

      // Switch back to OTP.
      final back = find.text('Login with mobile OTP');
      await tester.ensureVisible(back);
      await tester.tap(back);
      await tester.pumpAndSettle();
      expect(find.text('Get OTP'), findsOneWidget);
    });

    testWidgets('is hidden for parent accounts', (tester) async {
      final repository = await _repo(enabled: true);
      await _pump(tester, repository, const LoginScreen());

      await tester.tap(find.text('Parent'));
      await tester.pumpAndSettle();
      expect(find.text('Login with Roll No & Password'), findsNothing);
    });
  });

  group('Forgot password form', () {
    Future<void> openResetStep(
      WidgetTester tester,
      _FakeAuthRepository repository,
    ) async {
      await _pump(
        tester,
        repository,
        const ForgotPasswordScreen(initialIdentifier: 'R123'),
      );
      await tester.tap(find.text('Send OTP'));
      await tester.pumpAndSettle();
      expect(find.text('OTP sent to ******1234'), findsOneWidget);
      expect(find.text('Resend OTP in 30s'), findsOneWidget);
    }

    Future<void> fillAndSubmit(
      WidgetTester tester, {
      required String otp,
      required String password,
      required String confirm,
    }) async {
      await tester.enterText(find.byKey(const ValueKey('forgot_otp')), otp);
      await tester.enterText(
        find.byKey(const ValueKey('forgot_new_password')),
        password,
      );
      await tester.enterText(
        find.byKey(const ValueKey('forgot_confirm_password')),
        confirm,
      );
      final submit = find.text('Set password');
      await tester.ensureVisible(submit);
      await tester.tap(submit);
      await tester.pump();
    }

    testWidgets('rejects passwords that do not match', (tester) async {
      final repository = await _repo();
      await openResetStep(tester, repository);

      await fillAndSubmit(
        tester,
        otp: '123456',
        password: 'secret1',
        confirm: 'secret2',
      );

      expect(find.text('Passwords do not match'), findsOneWidget);
      expect(repository.resetCalls, isEmpty);
      expect(tester.takeException(), isNull);
      await tester.pump(const Duration(seconds: 31));
    });

    testWidgets('rejects passwords shorter than 6 characters', (tester) async {
      final repository = await _repo();
      await openResetStep(tester, repository);

      await fillAndSubmit(
        tester,
        otp: '123456',
        password: 'abc',
        confirm: 'abc',
      );

      expect(
        find.text('Password must be at least 6 characters'),
        findsOneWidget,
      );
      expect(repository.resetCalls, isEmpty);
      await tester.pump(const Duration(seconds: 31));
    });

    testWidgets('OTP field keeps digits only', (tester) async {
      final repository = await _repo();
      await openResetStep(tester, repository);

      await tester.enterText(
        find.byKey(const ValueKey('forgot_otp')),
        '12ab34567',
      );
      final field = tester.widget<EditableText>(
        find.descendant(
          of: find.byKey(const ValueKey('forgot_otp')),
          matching: find.byType(EditableText),
        ),
      );
      expect(field.controller.text, '123456');
      await tester.pump(const Duration(seconds: 31));
    });

    testWidgets('valid form resets the password, then signs in', (
      tester,
    ) async {
      final repository = await _repo(enabled: true);
      await _pump(tester, repository, const LoginScreen());

      final toggle = find.text('Login with Roll No & Password');
      await tester.ensureVisible(toggle);
      await tester.tap(toggle);
      await tester.pumpAndSettle();
      await tester.enterText(
        find.byKey(const ValueKey('password_login_identifier')),
        'R123',
      );
      final forgot = find.text('Forgot password?');
      await tester.ensureVisible(forgot);
      await tester.tap(forgot);
      await tester.pumpAndSettle();

      // Identifier is carried over from the login form.
      await tester.tap(find.text('Send OTP'));
      await tester.pumpAndSettle();
      await fillAndSubmit(
        tester,
        otp: '123456',
        password: 'secret1',
        confirm: 'secret1',
      );
      await tester.pumpAndSettle();

      expect(repository.resetCalls, ['R123/123456/secret1']);
      expect(repository.loginCalls, ['R123/secret1/student']);
      // Back on the login screen; a 401 reads as wrong credentials.
      expect(find.text('Login'), findsOneWidget);
      expect(find.text('Wrong Roll No or password'), findsOneWidget);
    });
  });
}
