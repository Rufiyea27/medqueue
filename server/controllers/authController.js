const User = require('../models/User');
const generateToken = require('../utils/generateToken');

const buildUserPayload = (user) => {
  const payload = {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
  if (user.role === 'DOCTOR' && user.doctorId) payload.doctorId = user.doctorId;
  if (user.role === 'RECEPTIONIST' && user.assignedDoctorId) {
    payload.assignedDoctorId = user.assignedDoctorId;
  }
  return payload;
};

exports.registerPatient = async (req, res, next) => {
  try {
    const { name, email, phone, password, age, sex, address } = req.body;

    if (!name || !email || !phone || !password) {
      return res.status(400).json({
        success: false,
        message: 'name, email, phone, and password are required',
        code: 'VALIDATION_ERROR',
      });
    }

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists',
        code: 'EMAIL_ALREADY_EXISTS',
      });
    }

    const user = await User.create({
      name,
      email,
      phone,
      password,
      role: 'PATIENT',
      age,
      sex,
      address,
    });

    res.status(201).json({
      success: true,
      token: generateToken(user._id),
      user: buildUserPayload(user),
    });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
        code: 'VALIDATION_ERROR',
      });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select(
      '+password',
    );
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
        code: 'INVALID_CREDENTIALS',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Account has been deactivated',
        code: 'ACCOUNT_DEACTIVATED',
      });
    }

    res.status(200).json({
      success: true,
      token: generateToken(user._id),
      user: buildUserPayload(user),
    });
  } catch (err) {
    next(err);
  }
};

exports.getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    user: {
      ...buildUserPayload(req.user),
      phone: req.user.phone,
    },
  });
};
