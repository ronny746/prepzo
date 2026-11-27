import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_screenutil_plus/flutter_screenutil_plus.dart';
import 'package:lms/core/theme/app_theme.dart';
import 'package:lms/features/authentication/data/repositories/auth_repository.dart';
import 'package:lms/features/authentication/presentation/bloc/auth_bloc.dart';
import 'package:lms/features/authentication/presentation/forgot_password_screen.dart';
import 'package:lms/features/authentication/presentation/widgets/auth_layout.dart';
import 'package:lms/routes/app_router.dart';
import 'package:phosphoricons_flutter/phosphoricons_flutter.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _phoneController = TextEditingController();
  final _otpController = TextEditingController();
  final _identifierController = TextEditingController();
  final _passwordController = TextEditingController();

  String _selectedRole =
      'student'; // mobile app supports student and parent accounts only
  int _currentStep = 0; // 0: Phone Number, 1: OTP

  // Roll No + password sign-in is offered only when the admin turns on
  // `enableStudentPasswordLogin` (GET /public-settings). OTP stays default.
  bool _passwordLoginEnabled = false;
  bool _usePassword = false;
  bool _obscurePassword = true;

  Timer? _timer;
  // Resend becomes available after this many seconds (QA 1.4). The server
  // has no resend cooldown (server/modules/auth requestOtp) and every OTP
  // stays valid for 5 minutes, so a short wait is safe.
  static const int _resendSeconds = 30;
  int _startSeconds = _resendSeconds;
  bool _canResend = false;

  @override
  void initState() {
    super.initState();
    _loadPasswordLoginSetting();
  }

  Future<void> _loadPasswordLoginSetting() async {
    final enabled = await context
        .read<AuthRepository>()
        .isStudentPasswordLoginEnabled();
    if (!mounted) return;
    setState(() {
      _passwordLoginEnabled = enabled;
      if (!enabled) _usePassword = false;
    });
  }

  @override
  void dispose() {
    _phoneController.dispose();
    _otpController.dispose();
    _identifierController.dispose();
    _passwordController.dispose();
    _stopTimer();
    super.dispose();
  }

  void _setPasswordMode(bool usePassword) {
    FocusScope.of(context).unfocus();
    _stopTimer();
    setState(() {
      _usePassword = usePassword;
      _currentStep = 0;
      // Password sign-in is for student accounts only.
      if (usePassword) _selectedRole = 'student';
    });
  }

  void _loginWithPassword() {
    final identifier = _identifierController.text.trim();
    final password = _passwordController.text;
    if (identifier.isEmpty) {
      _showError('Please enter your Roll No or mobile number.');
      return;
    }
    if (password.isEmpty) {
      _showError('Please enter your password.');
      return;
    }
    FocusScope.of(context).unfocus();
    context.read<AuthBloc>().add(
      AuthLoginRequested(
        email: identifier,
        password: password,
        role: 'student',
      ),
    );
  }

  Future<void> _openForgotPassword() async {
    FocusScope.of(context).unfocus();
    final result = await Navigator.pushNamed(
      context,
      AppRoutes.forgotPassword,
      arguments: _identifierController.text.trim(),
    );
    if (!mounted || result is! ForgotPasswordResult) return;
    // New password is set: sign in with it through the normal login path.
    _identifierController.text = result.identifier;
    _passwordController.text = result.password;
    setState(() => _usePassword = true);
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Password set. Signing you in...'),
        backgroundColor: AppTheme.success,
      ),
    );
    context.read<AuthBloc>().add(
      AuthLoginRequested(
        email: result.identifier,
        password: result.password,
        role: 'student',
      ),
    );
  }

  void _showError(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message), backgroundColor: AppTheme.error),
    );
  }

  void _startTimer() {
    _stopTimer();
    setState(() {
      _startSeconds = _resendSeconds;
      _canResend = false;
    });

    _timer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (!mounted) {
        _stopTimer();
        return;
      }
      if (_startSeconds <= 1) {
        _stopTimer();
        setState(() => _canResend = true);
      } else {
        setState(() => _startSeconds--);
      }
    });
  }

  void _stopTimer() {
    _timer?.cancel();
    _timer = null;
  }

  String _formattedTime() {
    final minutes = (_startSeconds ~/ 60).toString().padLeft(2, '0');
    final seconds = (_startSeconds % 60).toString().padLeft(2, '0');
    return '$minutes:$seconds';
  }

  void _requestOtp() {
    final identity = _phoneController.text.trim();
    final validIdentity = identity.replaceAll(RegExp(r'\D'), '').length == 10;
    if (!validIdentity) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Please enter a valid 10-digit mobile number.'),
        ),
      );
      return;
    }
    context.read<AuthBloc>().add(
      AuthOtpRequested(mobileNumber: identity, role: _selectedRole),
    );
  }

  void _verifyOtp() {
    final identity = _phoneController.text.trim();
    final otp = _otpController.text.trim();

    if (identity.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please enter your account identifier')),
      );
      return;
    }

    if (otp.isEmpty) {
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(const SnackBar(content: Text('Please enter 6-digit OTP')));
      return;
    }

    if (!RegExp(r'^\d{6}$').hasMatch(otp)) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please enter the 6-digit OTP.')),
      );
      return;
    }

    context.read<AuthBloc>().add(
      AuthOtpVerifyRequested(phone: identity, otp: otp, role: _selectedRole),
    );
  }

  @override
  Widget build(BuildContext context) {
    return BlocListener<AuthBloc, AuthState>(
      listener: (context, state) {
        if (state.status == AuthStatus.authenticated) {
          final session = state.session;
          final user = session?.user;
          final token = session?.accessToken ?? '';

          if (user != null && user.isProfileIncomplete && token.isNotEmpty) {
            Navigator.pushNamedAndRemoveUntil(
              context,
              AppRoutes.completeProfile,
              (route) => false,
            );
          } else {
            final role = (user?.role ?? 'STUDENT').toUpperCase().trim();
            final route = switch (role) {
              'PARENT' => AppRoutes.parentDashboard,
              _ => AppRoutes.studentDashboard,
            };

            Navigator.pushNamedAndRemoveUntil(context, route, (route) => false);
          }
        }

        if (state.otpSent) {
          if (_currentStep == 0) {
            setState(() => _currentStep = 1);
            _startTimer();
          }
          if (state.otpMessage != null && state.otpMessage!.isNotEmpty) {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                content: Text(state.otpMessage!),
                backgroundColor: AppTheme.success,
              ),
            );
          }
        }

        if (state.errorMessage != null && state.errorMessage!.isNotEmpty) {
          // Show the error now, not after an earlier snackbar times out.
          ScaffoldMessenger.of(context)
            ..hideCurrentSnackBar()
            ..showSnackBar(
              SnackBar(
                content: Text(state.errorMessage!),
                backgroundColor: AppTheme.error,
              ),
            );
        }
      },
      child: AuthLayout(
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Branding Header
              Center(
                child: Column(
                  children: [
                    Container(
                      width: 180.w,
                      height: 60.h,
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(16.r),
                        border: Border.all(
                          color: AppTheme.accent.withValues(alpha: 0.55),
                        ),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.15),
                            blurRadius: 8,
                            offset: Offset(0, 3.h),
                          ),
                        ],
                      ),
                      padding: EdgeInsets.symmetric(
                        horizontal: 12.w,
                        vertical: 8.h,
                      ),
                      child: Image.asset(
                        'assets/images/prepzo_logo.webp',
                        fit: BoxFit.contain,
                      ),
                    ),
                    SizedBox(height: 12.h),
                    // Prepzo wordmark: "prep" in white, "zo" in brand amber.
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          'prep',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 22.sp,
                            fontWeight: FontWeight.w900,
                            letterSpacing: -0.5,
                          ),
                        ),
                        Text(
                          'zo',
                          style: TextStyle(
                            color: AppTheme.secondary,
                            fontSize: 22.sp,
                            fontWeight: FontWeight.w900,
                            letterSpacing: -0.5,
                          ),
                        ),
                      ],
                    ),
                    SizedBox(height: 2.h),
                    Text(
                      'smart prep, learn anytime anywhere',
                      style: TextStyle(
                        color: AppTheme.secondary.withValues(alpha: 0.95),
                        fontSize: 10.sp,
                        fontWeight: FontWeight.w700,
                        letterSpacing: 0.5,
                      ),
                    ),
                    SizedBox(height: 6.h),
                    Text(
                      _usePassword
                          ? 'Sign in with your Roll No and password'
                          : (_currentStep == 0
                                ? 'Enter your registered mobile number to continue'
                                : 'Verify the OTP sent to your mobile number'),
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        color: Colors.white.withValues(alpha: 0.7),
                        fontSize: 10.sp,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 24),

              BlocBuilder<AuthBloc, AuthState>(
                builder: (context, state) {
                  return AnimatedSwitcher(
                    duration: const Duration(milliseconds: 300),
                    child: _usePassword
                        ? _buildPasswordForm(state)
                        : (_currentStep == 0
                              ? _buildStepPhoneInput(state)
                              : _buildStepOtpInput(state)),
                  );
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  // STEP 1: Phone Input UI
  Widget _buildStepPhoneInput(AuthState state) {
    return Column(
      key: const ValueKey('step_phone'),
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Role Selector Bar
        Container(
          padding: EdgeInsets.all(4.w),
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.1),
            borderRadius: BorderRadius.circular(12.r),
            border: Border.all(color: Colors.white.withValues(alpha: 0.15)),
          ),
          child: Row(
            children: [
              Expanded(
                child: GestureDetector(
                  onTap: () => setState(() => _selectedRole = 'student'),
                  child: Container(
                    padding: EdgeInsets.symmetric(vertical: 8.h),
                    decoration: BoxDecoration(
                      color: _selectedRole == 'student'
                          ? Colors.white
                          : Colors.transparent,
                      borderRadius: BorderRadius.circular(10.r),
                    ),
                    child: FittedBox(
                      fit: BoxFit.scaleDown,
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          PhosphorIcon(
                            PhosphorIcons.graduationCap,
                            size: 14.sp,
                            color: _selectedRole == 'student'
                                ? AppTheme.primary
                                : Colors.white70,
                          ),
                          SizedBox(width: 6.w),
                          Text(
                            'Student',
                            style: TextStyle(
                              fontWeight: FontWeight.w800,
                              fontSize: 12.sp,
                              color: _selectedRole == 'student'
                                  ? AppTheme.primary
                                  : Colors.white,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
              Expanded(
                child: GestureDetector(
                  onTap: () => setState(() => _selectedRole = 'parent'),
                  child: Container(
                    padding: EdgeInsets.symmetric(vertical: 8.h),
                    decoration: BoxDecoration(
                      color: _selectedRole == 'parent'
                          ? Colors.white
                          : Colors.transparent,
                      borderRadius: BorderRadius.circular(10.r),
                    ),
                    child: FittedBox(
                      fit: BoxFit.scaleDown,
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          PhosphorIcon(
                            PhosphorIcons.usersThree,
                            size: 14.sp,
                            color: _selectedRole == 'parent'
                                ? AppTheme.primary
                                : Colors.white70,
                          ),
                          SizedBox(width: 6.w),
                          Text(
                            'Parent',
                            style: TextStyle(
                              fontWeight: FontWeight.w800,
                              fontSize: 12.sp,
                              color: _selectedRole == 'parent'
                                  ? AppTheme.primary
                                  : Colors.white,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),

        SizedBox(height: 16.h),

        Text(
          'REGISTERED MOBILE NUMBER',
          style: TextStyle(
            color: Colors.white70,
            fontSize: 9.sp,
            fontWeight: FontWeight.w800,
            letterSpacing: 0.8,
          ),
        ),
        SizedBox(height: 6.h),
        TextField(
          controller: _phoneController,
          // Digits only, at most 10 (QA 1.2). TextInputType.number shows a
          // plain digit pad; the formatters also clean pasted text.
          keyboardType: TextInputType.number,
          inputFormatters: [
            FilteringTextInputFormatter.digitsOnly,
            LengthLimitingTextInputFormatter(10),
          ],
          maxLength: 10,
          onChanged: (_) => setState(() {}),
          style: TextStyle(
            color: Colors.white,
            fontWeight: FontWeight.bold,
            fontSize: 14.sp,
          ),
          decoration: InputDecoration(
            counterText: '',
            prefixIcon: Icon(
              Icons.phone_iphone_rounded,
              color: Colors.white60,
              size: 20.sp,
            ),
            hintText: 'Enter 10-digit mobile number',
            hintStyle: TextStyle(color: Colors.white38, fontSize: 12.sp),
            filled: true,
            fillColor: Colors.white.withValues(alpha: 0.1),
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12.r),
              borderSide: BorderSide(
                color: Colors.white.withValues(alpha: 0.2),
              ),
            ),
            enabledBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12.r),
              borderSide: BorderSide(
                color: Colors.white.withValues(alpha: 0.2),
              ),
            ),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12.r),
              borderSide: const BorderSide(color: Colors.white),
            ),
          ),
        ),

        SizedBox(height: 20.h),

        SizedBox(
          width: double.infinity,
          child: ElevatedButton(
            onPressed: state.isSendingOtp ? null : _requestOtp,
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.white,
              foregroundColor: AppTheme.primary,
              padding: EdgeInsets.symmetric(vertical: 14.h),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12.r),
              ),
              elevation: 2,
            ),
            child: state.isSendingOtp
                ? SizedBox(
                    height: 18.w,
                    width: 18.w,
                    child: const CircularProgressIndicator(
                      color: AppTheme.primary,
                      strokeWidth: 2,
                    ),
                  )
                : Text(
                    'Get OTP',
                    style: TextStyle(
                      fontWeight: FontWeight.w900,
                      fontSize: 14.sp,
                    ),
                  ),
          ),
        ),

        if (_passwordLoginEnabled && _selectedRole == 'student') ...[
          SizedBox(height: 8.h),
          _buildModeSwitch(
            label: 'Login with Roll No & Password',
            icon: Icons.badge_outlined,
            onPressed: () => _setPasswordMode(true),
          ),
        ],
      ],
    );
  }

  // Roll No (or mobile) + password sign-in. Shown only when the admin has
  // turned it on; success follows the same path as OTP sign-in.
  Widget _buildPasswordForm(AuthState state) {
    final isLoading = state.status == AuthStatus.loading;
    return AutofillGroup(
      key: const ValueKey('step_password'),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _fieldLabel('ROLL NO OR MOBILE NUMBER'),
          SizedBox(height: 6.h),
          TextField(
            key: const ValueKey('password_login_identifier'),
            controller: _identifierController,
            keyboardType: TextInputType.text,
            textInputAction: TextInputAction.next,
            autofillHints: const [AutofillHints.username],
            style: TextStyle(
              color: Colors.white,
              fontWeight: FontWeight.bold,
              fontSize: 14.sp,
            ),
            decoration: _fieldDecoration(
              hint: 'Roll No or mobile number',
              icon: Icons.badge_outlined,
            ),
          ),
          SizedBox(height: 14.h),
          _fieldLabel('PASSWORD'),
          SizedBox(height: 6.h),
          TextField(
            key: const ValueKey('password_login_password'),
            controller: _passwordController,
            obscureText: _obscurePassword,
            keyboardType: TextInputType.visiblePassword,
            textInputAction: TextInputAction.done,
            autofillHints: const [AutofillHints.password],
            onSubmitted: (_) => isLoading ? null : _loginWithPassword(),
            style: TextStyle(
              color: Colors.white,
              fontWeight: FontWeight.bold,
              fontSize: 14.sp,
            ),
            decoration: _fieldDecoration(
              hint: 'Enter your password',
              icon: Icons.lock_outline_rounded,
              suffix: IconButton(
                tooltip: _obscurePassword ? 'Show password' : 'Hide password',
                onPressed: () =>
                    setState(() => _obscurePassword = !_obscurePassword),
                icon: Icon(
                  _obscurePassword
                      ? Icons.visibility_off_outlined
                      : Icons.visibility_outlined,
                  color: Colors.white60,
                  size: 20.sp,
                ),
              ),
            ),
          ),
          Align(
            alignment: Alignment.centerRight,
            child: TextButton(
              onPressed: isLoading ? null : _openForgotPassword,
              child: Text(
                'Forgot password?',
                style: TextStyle(
                  color: Colors.white,
                  fontWeight: FontWeight.bold,
                  fontSize: 12.sp,
                  decoration: TextDecoration.underline,
                  decorationColor: Colors.white,
                ),
              ),
            ),
          ),
          SizedBox(height: 4.h),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton(
              onPressed: isLoading ? null : _loginWithPassword,
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.white,
                foregroundColor: AppTheme.primary,
                padding: EdgeInsets.symmetric(vertical: 14.h),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12.r),
                ),
                elevation: 2,
              ),
              child: isLoading
                  ? SizedBox(
                      height: 18.w,
                      width: 18.w,
                      child: const CircularProgressIndicator(
                        color: AppTheme.primary,
                        strokeWidth: 2,
                      ),
                    )
                  : Text(
                      'Login',
                      style: TextStyle(
                        fontWeight: FontWeight.w900,
                        fontSize: 14.sp,
                      ),
                    ),
            ),
          ),
          SizedBox(height: 10.h),
          Center(
            child: Text(
              'First time? Tap Forgot password to set one.',
              textAlign: TextAlign.center,
              style: TextStyle(
                color: Colors.white.withValues(alpha: 0.7),
                fontSize: 11.sp,
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
          SizedBox(height: 8.h),
          _buildModeSwitch(
            label: 'Login with mobile OTP',
            icon: Icons.phone_iphone_rounded,
            onPressed: isLoading ? null : () => _setPasswordMode(false),
          ),
        ],
      ),
    );
  }

  Widget _buildModeSwitch({
    required String label,
    required IconData icon,
    required VoidCallback? onPressed,
  }) {
    return SizedBox(
      width: double.infinity,
      child: OutlinedButton.icon(
        onPressed: onPressed,
        icon: Icon(icon, size: 16.sp, color: Colors.white),
        label: Text(
          label,
          textAlign: TextAlign.center,
          style: TextStyle(
            color: Colors.white,
            fontWeight: FontWeight.w700,
            fontSize: 12.sp,
          ),
        ),
        style: OutlinedButton.styleFrom(
          padding: EdgeInsets.symmetric(vertical: 12.h, horizontal: 12.w),
          side: BorderSide(color: Colors.white.withValues(alpha: 0.3)),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12.r),
          ),
        ),
      ),
    );
  }

  Widget _fieldLabel(String text) {
    return Text(
      text,
      style: TextStyle(
        color: Colors.white70,
        fontSize: 9.sp,
        fontWeight: FontWeight.w800,
        letterSpacing: 0.8,
      ),
    );
  }

  InputDecoration _fieldDecoration({
    required String hint,
    required IconData icon,
    Widget? suffix,
  }) {
    final border = OutlineInputBorder(
      borderRadius: BorderRadius.circular(12.r),
      borderSide: BorderSide(color: Colors.white.withValues(alpha: 0.2)),
    );
    return InputDecoration(
      prefixIcon: Icon(icon, color: Colors.white60, size: 20.sp),
      suffixIcon: suffix,
      hintText: hint,
      hintStyle: TextStyle(color: Colors.white38, fontSize: 12.sp),
      filled: true,
      fillColor: Colors.white.withValues(alpha: 0.1),
      border: border,
      enabledBorder: border,
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12.r),
        borderSide: const BorderSide(color: Colors.white),
      ),
    );
  }

  // STEP 2: OTP input with a short resend timer
  Widget _buildStepOtpInput(AuthState state) {
    return Column(
      key: const ValueKey('step_otp'),
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Account identifier & Edit button
        Container(
          padding: EdgeInsets.all(10.w),
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.1),
            borderRadius: BorderRadius.circular(12.r),
            border: Border.all(color: Colors.white.withValues(alpha: 0.15)),
          ),
          child: Row(
            children: [
              Icon(
                Icons.phone_android_rounded,
                color: Colors.white70,
                size: 16.sp,
              ),
              SizedBox(width: 8.w),
              Expanded(
                child: Text(
                  _phoneController.text,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.bold,
                    fontSize: 13.sp,
                  ),
                ),
              ),
              SizedBox(width: 8.w),
              GestureDetector(
                onTap: () {
                  _stopTimer();
                  setState(() => _currentStep = 0);
                },
                child: Text(
                  'Edit account',
                  style: TextStyle(
                    color: AppTheme.primary,
                    fontWeight: FontWeight.bold,
                    fontSize: 11.sp,
                    decoration: TextDecoration.underline,
                  ),
                ),
              ),
            ],
          ),
        ),

        SizedBox(height: 16.h),

        Text(
          'ENTER 6-DIGIT OTP',
          style: TextStyle(
            color: Colors.white70,
            fontSize: 9.sp,
            fontWeight: FontWeight.w800,
            letterSpacing: 0.8,
          ),
        ),
        SizedBox(height: 6.h),
        TextField(
          controller: _otpController,
          keyboardType: TextInputType.number,
          inputFormatters: [
            FilteringTextInputFormatter.digitsOnly,
            LengthLimitingTextInputFormatter(6),
          ],
          textAlign: TextAlign.center,
          style: TextStyle(
            color: Colors.white,
            fontWeight: FontWeight.bold,
            fontSize: 16.sp,
            letterSpacing: 3.0,
          ),
          decoration: InputDecoration(
            hintText: 'Enter 6-digit OTP',
            hintStyle: TextStyle(
              color: Colors.white38,
              fontSize: 12.sp,
              letterSpacing: 0,
            ),
            filled: true,
            fillColor: Colors.white.withValues(alpha: 0.1),
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12.r),
              borderSide: BorderSide(
                color: Colors.white.withValues(alpha: 0.2),
              ),
            ),
            enabledBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12.r),
              borderSide: BorderSide(
                color: Colors.white.withValues(alpha: 0.2),
              ),
            ),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12.r),
              borderSide: const BorderSide(color: Colors.white),
            ),
          ),
        ),

        SizedBox(height: 12.h),

        Center(
          child: _canResend
              ? TextButton(
                  onPressed: state.isSendingOtp
                      ? null
                      : () {
                          _requestOtp();
                          _startTimer();
                        },
                  child: Text(
                    'Resend OTP',
                    style: TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.bold,
                      fontSize: 12.sp,
                      decoration: TextDecoration.underline,
                    ),
                  ),
                )
              : Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      Icons.timer_outlined,
                      color: Colors.white60,
                      size: 14.sp,
                    ),
                    SizedBox(width: 6.w),
                    Text(
                      'Resend OTP in ${_formattedTime()}',
                      style: TextStyle(
                        color: Colors.white.withValues(alpha: 0.7),
                        fontSize: 11.sp,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
        ),

        SizedBox(height: 16.h),

        SizedBox(
          width: double.infinity,
          child: ElevatedButton(
            onPressed: state.status == AuthStatus.loading ? null : _verifyOtp,
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.white,
              foregroundColor: AppTheme.primary,
              padding: EdgeInsets.symmetric(vertical: 14.h),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12.r),
              ),
              elevation: 2,
            ),
            child: state.status == AuthStatus.loading
                ? SizedBox(
                    height: 18.w,
                    width: 18.w,
                    child: const CircularProgressIndicator(
                      color: AppTheme.primary,
                      strokeWidth: 2,
                    ),
                  )
                : Text(
                    'Verify & Continue',
                    style: TextStyle(
                      fontWeight: FontWeight.w900,
                      fontSize: 14.sp,
                    ),
                  ),
          ),
        ),
      ],
    );
  }
}
