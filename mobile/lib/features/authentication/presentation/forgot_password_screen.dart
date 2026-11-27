import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_screenutil_plus/flutter_screenutil_plus.dart';
import 'package:lms/core/network/api_exception.dart';
import 'package:lms/core/theme/app_theme.dart';
import 'package:lms/features/authentication/data/repositories/auth_repository.dart';
import 'package:lms/features/authentication/presentation/widgets/auth_layout.dart';

/// Returned to the login screen after a new password is set, so it can sign
/// the student in through the normal login path.
class ForgotPasswordResult {
  const ForgotPasswordResult({
    required this.identifier,
    required this.password,
  });

  final String identifier;
  final String password;
}

/// Forgot / first-time password for students: Roll No or mobile -> OTP to the
/// linked phone -> new password. Pops with a [ForgotPasswordResult].
class ForgotPasswordScreen extends StatefulWidget {
  const ForgotPasswordScreen({super.key, this.initialIdentifier});

  final String? initialIdentifier;

  @override
  State<ForgotPasswordScreen> createState() => _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends State<ForgotPasswordScreen> {
  // Matches the server's wait between OTP requests (429 otherwise).
  static const int _resendSeconds = 30;
  static const int _minPasswordLength = 6;

  late final TextEditingController _identifierController =
      TextEditingController(text: widget.initialIdentifier ?? '');
  final _otpController = TextEditingController();
  final _passwordController = TextEditingController();
  final _confirmController = TextEditingController();
  final _requestFormKey = GlobalKey<FormState>();
  final _resetFormKey = GlobalKey<FormState>();

  bool _otpSent = false;
  String _maskedPhone = '';
  bool _sending = false;
  bool _resetting = false;
  bool _obscurePassword = true;
  bool _obscureConfirm = true;

  Timer? _timer;
  int _secondsLeft = 0;

  @override
  void dispose() {
    _timer?.cancel();
    _identifierController.dispose();
    _otpController.dispose();
    _passwordController.dispose();
    _confirmController.dispose();
    super.dispose();
  }

  void _startTimer() {
    _timer?.cancel();
    setState(() => _secondsLeft = _resendSeconds);
    _timer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (!mounted) {
        timer.cancel();
        return;
      }
      setState(() => _secondsLeft--);
      if (_secondsLeft <= 0) timer.cancel();
    });
  }

  Future<void> _sendOtp() async {
    if (_sending) return;
    if (!_otpSent && !(_requestFormKey.currentState?.validate() ?? false)) {
      return;
    }
    FocusScope.of(context).unfocus();
    setState(() => _sending = true);
    try {
      final masked = await context
          .read<AuthRepository>()
          .requestPasswordResetOtp(_identifierController.text.trim());
      if (!mounted) return;
      setState(() {
        _otpSent = true;
        _maskedPhone = masked;
      });
      _startTimer();
      // The green "OTP sent to ..." banner confirms it; a snackbar here would
      // cover the Set password button on small phones.
      ScaffoldMessenger.of(context).hideCurrentSnackBar();
    } on ApiException catch (e) {
      _showMessage(e.message);
    } catch (_) {
      _showMessage('Could not send the OTP. Please try again.');
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  Future<void> _setPassword() async {
    if (_resetting) return;
    if (!(_resetFormKey.currentState?.validate() ?? false)) return;
    FocusScope.of(context).unfocus();
    final identifier = _identifierController.text.trim();
    final password = _passwordController.text;
    setState(() => _resetting = true);
    try {
      await context.read<AuthRepository>().resetPassword(
        identifier: identifier,
        otp: _otpController.text.trim(),
        newPassword: password,
      );
      if (!mounted) return;
      Navigator.of(
        context,
      ).pop(ForgotPasswordResult(identifier: identifier, password: password));
    } on ApiException catch (e) {
      _showMessage(e.message);
    } catch (_) {
      _showMessage('Could not set the password. Please try again.');
    } finally {
      if (mounted) setState(() => _resetting = false);
    }
  }

  void _changeIdentifier() {
    _timer?.cancel();
    setState(() {
      _otpSent = false;
      _maskedPhone = '';
      _secondsLeft = 0;
      _otpController.clear();
    });
  }

  String get _otpSentText => _maskedPhone.isEmpty
      ? 'OTP sent to your registered mobile number'
      : 'OTP sent to $_maskedPhone';

  void _showMessage(String message, {bool isError = true}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: Text(message),
          backgroundColor: isError ? AppTheme.error : AppTheme.success,
        ),
      );
  }

  // Validators for the reset form.
  static String? validateOtp(String? value) {
    final otp = (value ?? '').trim();
    if (!RegExp(r'^\d{6}$').hasMatch(otp)) return 'Enter the 6-digit OTP';
    return null;
  }

  static String? validateNewPassword(String? value) {
    if (value == null || value.isEmpty) return 'Please enter a new password';
    if (value.length < _minPasswordLength) {
      return 'Password must be at least $_minPasswordLength characters';
    }
    return null;
  }

  String? _validateConfirm(String? value) {
    if (value == null || value.isEmpty) return 'Please confirm your password';
    if (value != _passwordController.text) return 'Passwords do not match';
    return null;
  }

  @override
  Widget build(BuildContext context) {
    return AuthLayout(
      onBackPressed: () => Navigator.of(context).maybePop(),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _buildHeader(),
          SizedBox(height: 24.h),
          AnimatedSwitcher(
            duration: const Duration(milliseconds: 250),
            child: _otpSent ? _buildResetStep() : _buildRequestStep(),
          ),
        ],
      ),
    );
  }

  Widget _buildHeader() {
    return Center(
      child: Column(
        children: [
          Container(
            width: 56.w,
            height: 56.w,
            decoration: BoxDecoration(
              color: AppTheme.primary.withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(18.r),
              border: Border.all(
                color: AppTheme.primary.withValues(alpha: 0.2),
                width: 1.5,
              ),
            ),
            child: Icon(
              _otpSent ? Icons.lock_reset_rounded : Icons.key_rounded,
              color: AppTheme.secondary,
              size: 28.sp,
            ),
          ),
          SizedBox(height: 14.h),
          Text(
            _otpSent ? 'Set a new password' : 'Forgot password?',
            textAlign: TextAlign.center,
            style: TextStyle(
              color: Colors.white,
              fontSize: 20.sp,
              fontWeight: FontWeight.bold,
              letterSpacing: -0.5,
            ),
          ),
          SizedBox(height: 8.h),
          Text(
            _otpSent
                ? 'Enter the OTP and choose a password of at least '
                      '$_minPasswordLength characters.'
                : 'Enter your Roll No or registered mobile number. We will '
                      'send an OTP to the phone linked to your account.',
            textAlign: TextAlign.center,
            style: TextStyle(
              color: Colors.white.withValues(alpha: 0.6),
              fontSize: 12.sp,
              height: 1.4,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildRequestStep() {
    return Form(
      key: _requestFormKey,
      child: Column(
        key: const ValueKey('forgot_request'),
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          AuthTextField(
            controller: _identifierController,
            labelText: 'Roll No or mobile number',
            textInputAction: TextInputAction.done,
            prefixIcon: Icon(
              Icons.badge_outlined,
              color: Colors.white60,
              size: 20.sp,
            ),
            validator: (value) => (value ?? '').trim().isEmpty
                ? 'Please enter your Roll No or mobile number'
                : null,
          ),
          SizedBox(height: 20.h),
          AuthButton(
            text: 'Send OTP',
            isLoading: _sending,
            onPressed: _sendOtp,
          ),
        ],
      ),
    );
  }

  Widget _buildResetStep() {
    return Form(
      key: _resetFormKey,
      child: Column(
        key: const ValueKey('forgot_reset'),
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _buildSentBanner(),
          SizedBox(height: 16.h),
          AuthTextField(
            key: const ValueKey('forgot_otp'),
            controller: _otpController,
            labelText: '6-digit OTP',
            keyboardType: TextInputType.number,
            textInputAction: TextInputAction.next,
            maxLength: 6,
            inputFormatters: [
              FilteringTextInputFormatter.digitsOnly,
              LengthLimitingTextInputFormatter(6),
            ],
            autofillHints: const [AutofillHints.oneTimeCode],
            prefixIcon: Icon(
              Icons.sms_outlined,
              color: Colors.white60,
              size: 20.sp,
            ),
            validator: validateOtp,
          ),
          SizedBox(height: 14.h),
          AuthTextField(
            key: const ValueKey('forgot_new_password'),
            controller: _passwordController,
            labelText: 'New password',
            obscureText: _obscurePassword,
            keyboardType: TextInputType.visiblePassword,
            textInputAction: TextInputAction.next,
            prefixIcon: Icon(
              Icons.lock_outline_rounded,
              color: Colors.white60,
              size: 20.sp,
            ),
            suffixIcon: _visibilityToggle(
              obscured: _obscurePassword,
              onPressed: () =>
                  setState(() => _obscurePassword = !_obscurePassword),
            ),
            validator: validateNewPassword,
          ),
          SizedBox(height: 14.h),
          AuthTextField(
            key: const ValueKey('forgot_confirm_password'),
            controller: _confirmController,
            labelText: 'Confirm password',
            obscureText: _obscureConfirm,
            keyboardType: TextInputType.visiblePassword,
            textInputAction: TextInputAction.done,
            prefixIcon: Icon(
              Icons.lock_rounded,
              color: Colors.white60,
              size: 20.sp,
            ),
            suffixIcon: _visibilityToggle(
              obscured: _obscureConfirm,
              onPressed: () =>
                  setState(() => _obscureConfirm = !_obscureConfirm),
            ),
            validator: _validateConfirm,
          ),
          SizedBox(height: 8.h),
          Center(child: _buildResend()),
          SizedBox(height: 12.h),
          AuthButton(
            text: 'Set password',
            isLoading: _resetting,
            onPressed: _setPassword,
          ),
        ],
      ),
    );
  }

  Widget _buildSentBanner() {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 10.h),
      decoration: BoxDecoration(
        color: AppTheme.success.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(12.r),
        border: Border.all(color: AppTheme.success.withValues(alpha: 0.35)),
      ),
      child: Row(
        children: [
          Icon(
            Icons.mark_email_read_outlined,
            color: AppTheme.success,
            size: 18.sp,
          ),
          SizedBox(width: 8.w),
          Expanded(
            child: Text(
              _otpSentText,
              style: TextStyle(
                color: Colors.white,
                fontSize: 12.sp,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
          SizedBox(width: 8.w),
          GestureDetector(
            onTap: _resetting ? null : _changeIdentifier,
            child: Text(
              'Change',
              style: TextStyle(
                color: AppTheme.secondary,
                fontSize: 11.sp,
                fontWeight: FontWeight.bold,
                decoration: TextDecoration.underline,
                decorationColor: AppTheme.secondary,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildResend() {
    if (_secondsLeft > 0) {
      return Padding(
        padding: EdgeInsets.symmetric(vertical: 12.h),
        child: Text(
          'Resend OTP in ${_secondsLeft}s',
          textAlign: TextAlign.center,
          style: TextStyle(
            color: Colors.white.withValues(alpha: 0.7),
            fontSize: 11.sp,
            fontWeight: FontWeight.w600,
          ),
        ),
      );
    }
    return TextButton(
      onPressed: _sending || _resetting ? null : _sendOtp,
      child: _sending
          ? SizedBox(
              width: 16.w,
              height: 16.w,
              child: const CircularProgressIndicator(
                strokeWidth: 2,
                color: Colors.white,
              ),
            )
          : Text(
              'Resend OTP',
              style: TextStyle(
                color: Colors.white,
                fontWeight: FontWeight.bold,
                fontSize: 12.sp,
                decoration: TextDecoration.underline,
                decorationColor: Colors.white,
              ),
            ),
    );
  }

  Widget _visibilityToggle({
    required bool obscured,
    required VoidCallback onPressed,
  }) {
    return IconButton(
      tooltip: obscured ? 'Show password' : 'Hide password',
      onPressed: onPressed,
      icon: Icon(
        obscured ? Icons.visibility_off_outlined : Icons.visibility_outlined,
        color: Colors.white60,
        size: 20.sp,
      ),
    );
  }
}
