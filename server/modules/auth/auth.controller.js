const AuthService = require('./auth.service');
const { successResponse, errorResponse } = require('../../common/responses');
const { sendMobileOTP } = require('../../services/sms.service');
const OtpModel = require('../../models/otp.model');
const User = require('../users/users.model');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const env = require('../../config/env');

/** Cryptographically random 6-digit OTP. */
const generateOtp = () => crypto.randomInt(100000, 1000000).toString();

exports.login = async (req, res, next) => {
  try {
    const { email, password, role } = req.body;
    const data = await AuthService.login(email, password, role);
    return successResponse(res, `Login successful for portal: ${data.user.role}`, data);
  } catch (error) {
    if (error.status) return errorResponse(res, error.message, null, error.status);
    if (error.message.includes('Invalid email') || error.message.includes('password') || error.message.includes('portal')) {
      return errorResponse(res, error.message, null, 401);
    }
    next(error);
  }
};

exports.getMe = async (req, res, next) => {
  try {
    // req.user contains the decoded JWT
    return successResponse(res, 'Current user retrieved successfully', req.user);
  } catch (error) {
    next(error);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { oldPassword, newPassword } = req.body;
    await AuthService.changePassword(req.user.userId, oldPassword, newPassword);
    return successResponse(res, 'Password changed successfully');
  } catch (error) {
    if (error.message.includes('Invalid old password')) {
      return errorResponse(res, error.message, null, 400);
    }
    next(error);
  }
};

exports.requestOtp = async (req, res, next) => {
    try {
        // Mobile OTP is the single sign-in method for student, parent and
        // teacher portals. Unknown numbers can register only as students;
        // parent/teacher accounts must already be created by the institute.
        // Older clients did not include `role` in this request. Treat that
        // safely as the public student sign-in flow instead of rejecting it as
        // a parent request.
        const requestedRole = String(req.body.role || 'student').toLowerCase();
        if (!['student', 'parent', 'teacher'].includes(requestedRole)) {
            return errorResponse(res, 'Mobile OTP is available for students, parents, and teachers only.', null, 400);
        }
        const rawPhone = req.body.mobileNumber || req.body.phone || req.body.phoneNumber || req.body.mobile;
        
        if (!rawPhone) {
            return errorResponse(res, "Mobile number is required", null, 400);
        }

        const cleanPhone = String(rawPhone).replace(/\D/g, '').slice(-10);
        if (cleanPhone.length !== 10) {
            return errorResponse(res, "Please enter a valid 10-digit mobile number", null, 400);
        }

        const result = await sendMobileOTP(cleanPhone);
        // Why: previously a fallback OTP was saved and "sent" reported even when the
        // SMS never went out, leaving users waiting for a code that never arrives.
        if (!result.success || !result.otp) {
            return errorResponse(res, "Could not send OTP right now. Please try again.", null, 502);
        }

        await OtpModel.create({ phone: cleanPhone, otp: result.otp });

        return successResponse(res, "OTP sent successfully to mobile number", { phone: cleanPhone });
    } catch (err) {
        next(err);
    }
};

exports.verifyOtp = async (req, res, next) => {
    try {
        const { otp, isSignup, name, role } = req.body;
        const rawPhone = req.body.phone || req.body.mobileNumber || req.body.phoneNumber || req.body.mobile;
        const requestedRole = role || 'student';

        if (!['student', 'parent', 'teacher'].includes(String(requestedRole).toLowerCase())) {
            return errorResponse(res, 'Mobile OTP is available for students, parents, and teachers only.', null, 400);
        }

        if (!rawPhone || !otp) {
            return errorResponse(res, "Phone and OTP are required", null, 400);
        }

        const cleanPhone = String(rawPhone).replace(/\D/g, '').slice(-10);

        let user = await User.findOne({ phone: cleanPhone, role: requestedRole });

        // Typing the roll number in place of the OTP used to sign a student in.
        // Anyone knowing a mobile number and roll number could use it, so it is
        // gone; Roll No + password login (an admin setting) replaces it.
        // Prepzo keeps no master OTP for any role: the sent OTP is always required.
        {
            // Find the OTP in DB
            const otpRecord = await OtpModel.findOne({ phone: cleanPhone, otp: String(otp).trim() });

            if (!otpRecord) {
                return errorResponse(res, "Invalid or expired OTP", null, 400);
            }

            // OTP verified successfully, remove it from DB
            await OtpModel.deleteOne({ _id: otpRecord._id });
        }

        if (!user) {
            if (String(requestedRole).toLowerCase() !== 'student') {
                return errorResponse(res, `No registered ${String(requestedRole).toLowerCase()} account was found for this mobile number.`, null, 404);
            }
            // A matching phone signs in; an unknown student phone starts
            // the registration flow with a minimal profile.
            const Institute = require('../institutes/institutes.model');
            const defaultInstitute = await Institute.findOne();
            
            const defaultRole = requestedRole || 'student';
            const defaultFirstName = defaultRole === 'parent' ? 'Parent' : (defaultRole === 'teacher' ? 'Teacher' : 'Student');
            
            const userFields = {
                firstName: defaultFirstName,
                lastName: '',
                phone: cleanPhone,
                role: defaultRole,
                instituteId: defaultInstitute ? defaultInstitute._id : null,
                password: Math.random().toString(36).slice(-8) + 'A1!',
                email: `${defaultRole}_${cleanPhone}_${Date.now()}@prepzo.com`,
                metadata: {
                    isProfileIncomplete: true
                }
            };
            user = await User.create(userFields);
        }

        if (!user) {
            return errorResponse(res, "User account could not be found or initialized.", null, 404);
        }

        // Generate Session ID for single-device verification
        const sessionId = Math.random().toString(36).substring(2, 15);
        user.activeSessionId = sessionId;
        await User.updateOne(
            { _id: user._id },
            { $set: { activeSessionId: sessionId, lastLoginAt: new Date() } }
        );

        // Generate JWT Token
        const token = jwt.sign(
            { userId: user._id, role: user.role, instituteId: user.instituteId, sessionId }, 
            env.JWT_SECRET, 
            { expiresIn: '30d' }
        );

        const isNewUser = Boolean(
            !user.firstName || 
            user.firstName === 'Student' || 
            user.firstName === 'Parent' || 
            !user.metadata?.targetExam || 
            user.metadata?.isProfileIncomplete
        );

        return successResponse(res, isSignup ? "Registration successful" : "Login successful", {
            token,
            isNewUser,
            user: {
                id: user._id,
                _id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                phone: user.phone,
                role: user.role,
                metadata: user.metadata
            }
        });

    } catch (err) {
        // Handle MongoDB duplicate key errors gracefully
        if (err.code === 11000) {
            if (err.keyPattern?.email) {
                return errorResponse(res, "An account with this email already exists. Please log in instead.", null, 400);
            }
            if (err.keyPattern?.phone) {
                return errorResponse(res, "An account with this mobile number already exists. Please log in instead.", null, 400);
            }
            return errorResponse(res, "Account already exists. Please try logging in.", null, 400);
        }
        next(err);
    }
};

// Sliding session: a client with a still-valid token gets a fresh one, so a
// student who opens the app at least once a month is never signed out. The
// auth middleware has already checked the token, the account and the
// single-device sessionId before this runs.
exports.refreshToken = async (req, res, next) => {
    try {
        const { iat, exp, nbf, ...claims } = req.user;
        if (claims.isDeveloper) {
            return errorResponse(res, 'This token cannot be refreshed.', null, 403);
        }
        const payload = {
            ...claims,
            role: req.user.role,
            instituteId: req.user.instituteId,
            branchId: req.user.branchId,
        };
        const env = require('../../config/env');
        const token = jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
        return successResponse(res, 'Session refreshed', { token });
    } catch (err) {
        next(err);
    }
};

exports.verifyDevice = async (req, res, next) => {
    try {
        const { sessionId } = req.body;
        const user = req.user; // From verifyToken middleware

        if (user.activeSessionId !== sessionId) {
            return errorResponse(res, 'Session expired. Logged in from another device.', null, 401);
        }

        return successResponse(res, 'Session valid');
    } catch (err) {
        next(err);
    }
};

const { sendEmailOTP } = require('../../services/email.service');

exports.requestEmailOtp = async (req, res, next) => {
    try {
        const { email, role } = req.body;

        if (!email) {
            return errorResponse(res, "Email is required", null, 400);
        }
        
        const roleQuery = role === 'admin' ? 'admin' : role;

        const user = await User.findOne({ email: email.toLowerCase(), role: roleQuery });
        if (!user) {
            return errorResponse(res, `No ${role || 'user'} found with this email`, null, 404);
        }

        // Why: the OTP used to be a fixed '123456' for every account (admins included).
        // A static OTP is honoured only when STATIC_OTP is set AND NODE_ENV is
        // explicitly a non-production value (unset NODE_ENV fails closed), for
        // testing without SMTP. ALLOW_STATIC_OTP_IN_PRODUCTION=true is a temporary
        // override for production servers that have no SMTP configured yet; anyone
        // who knows an admin email can sign in while it is on, so remove it once
        // SMTP_USER/SMTP_PASS are set.
        const staticOtpAllowed = ['development', 'test', 'staging'].includes(process.env.NODE_ENV) ||
            process.env.ALLOW_STATIC_OTP_IN_PRODUCTION === 'true';
        const useStaticOtp = staticOtpAllowed && Boolean(process.env.STATIC_OTP);
        const otp = useStaticOtp ? String(process.env.STATIC_OTP) : generateOtp();

        await OtpModel.create({ email: email.toLowerCase(), otp });

        if (useStaticOtp) {
            return successResponse(res, "OTP sent successfully to email");
        }

        const result = await sendEmailOTP(email, otp);
        if (!result.success) {
            await OtpModel.deleteMany({ email: email.toLowerCase(), otp });
            return errorResponse(res, "Could not send OTP email right now. Please try again.", null, 502);
        }
        return successResponse(res, "OTP sent successfully to email");
    } catch (err) {
        next(err);
    }
};

exports.verifyEmailOtp = async (req, res, next) => {
    try {
        const { email, otp, role } = req.body;

        if (!email || !otp) {
            return errorResponse(res, "Email and OTP are required", null, 400);
        }

        const roleQuery = role === 'admin' ? 'admin' : role;

        const user = await User.findOne({ email: email.toLowerCase(), role: roleQuery });
        if (!user) {
            return errorResponse(res, "Invalid user credentials", null, 401);
        }

        // No master OTP: every login must match an OTP issued for this email.
        const validOtp = await OtpModel.findOne({ email: email.toLowerCase(), otp: String(otp).trim() });
        if (!validOtp) {
            return errorResponse(res, "Invalid or expired OTP", null, 401);
        }
        await OtpModel.deleteOne({ _id: validOtp._id });

        // Generate JWT
        const sessionId = Math.random().toString(36).substring(2, 15);
        user.activeSessionId = sessionId;
        await User.updateOne(
            { _id: user._id },
            { $set: { activeSessionId: sessionId, lastLoginAt: new Date() } }
        );

        const token = jwt.sign(
            { 
                userId: user._id, 
                role: user.role, 
                instituteId: user.instituteId,
                branchId: user.branchId,
                sessionId 
            },
            env.JWT_SECRET,
            { expiresIn: '30d' }
        );

        const userData = {
            _id: user._id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            phone: user.phone,
            role: user.role,
            profilePictureUrl: user.profilePictureUrl
        };

        return successResponse(res, "Login successful", { user: userData, token });
    } catch (err) {
        next(err);
    }
};

exports.developerMode = async (req, res, next) => {
    try {
        const { pin } = req.body;
        // Why: PIN and developer email were hardcoded in source. They now come from
        // env; if either is unset, developer mode is disabled entirely.
        const devPin = process.env.DEVELOPER_PIN;
        const devEmail = (process.env.DEVELOPER_EMAIL || '').toLowerCase();
        if (!devPin || !devEmail) {
            return errorResponse(res, "Developer Mode is disabled.", null, 403);
        }
        const pinBuf = Buffer.from(String(pin || ''));
        const devPinBuf = Buffer.from(devPin);
        if (pinBuf.length !== devPinBuf.length || !crypto.timingSafeEqual(pinBuf, devPinBuf)) {
            return errorResponse(res, "Invalid Developer PIN", null, 401);
        }

        const user = await User.findById(req.user.userId);
        if (!user || String(user.email || '').toLowerCase() !== devEmail) {
            return errorResponse(res, "Access Denied. You are not authorized for Developer Mode.", null, 403);
        }

        // Generate Developer Token
        const developerToken = jwt.sign(
            { userId: user._id, isDeveloper: true },
            env.JWT_SECRET,
            { expiresIn: '1h' }
        );

        return successResponse(res, "Developer Mode Activated", { developerToken });
    } catch (err) {
        next(err);
    }
};

// Forgot / set password (students, when admin allows password login).
exports.forgotPasswordRequest = async (req, res, next) => {
  try {
    const data = await AuthService.requestPasswordReset(req.body.identifier || req.body.rollNo || req.body.phone);
    return successResponse(res, `OTP sent to your registered mobile ${data.maskedPhone}`, data);
  } catch (error) {
    if (error.status) return errorResponse(res, error.message, null, error.status);
    next(error);
  }
};

exports.forgotPasswordReset = async (req, res, next) => {
  try {
    const { otp, newPassword } = req.body;
    const data = await AuthService.resetPassword(req.body.identifier || req.body.rollNo || req.body.phone, otp, newPassword);
    return successResponse(res, 'Password updated. Please sign in with your new password.', data);
  } catch (error) {
    if (error.status) return errorResponse(res, error.message, null, error.status);
    next(error);
  }
};
