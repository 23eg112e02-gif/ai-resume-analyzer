import exp from "express";
import jwt from "jsonwebtoken";
import { authenticate, register } from "../Services/authService.js";
import { UserTypeModel } from "../models/UserTypeModel.js";
import bcrypt from "bcryptjs";
import { uploadImage } from "../config/multer.js";
import cloudinary from "../config/cloudinary.js";
import { uploadToCloudinary } from "../config/CloudinaryUpload.js";
import { authenticateToken } from "../middleware/authMiddleware.js";

export const userRoute = exp.Router();

const isProd = process.env.NODE_ENV === "production";

const cookieOptions = {
  httpOnly: true,
  sameSite: isProd ? "none" : "lax",
  secure: isProd,
  maxAge: 60 * 60 * 1000, // 1 hour
};

//  Register user
userRoute.post(
  "/users",
  uploadImage.single("profileImage"),
  async (req, res, next) => {
    let cloudinaryResult;

    try {
      let userObj = req.body;

      // upload image
      if (req.file) {
        cloudinaryResult = await uploadToCloudinary(req.file.buffer);
      }

      const newUserObj = await register({
        ...userObj,
        role: "USER",
        profileImageUrl: cloudinaryResult?.secure_url,
      });

      res.status(201).json({
        message: "user created",
        payload: newUserObj,
      });
    } catch (err) {
      // rollback
      if (cloudinaryResult?.public_id) {
        await cloudinary.uploader.destroy(cloudinaryResult.public_id);
      }
      next(err);
    }
  }
);

//  Login
userRoute.post("/authenticate", async (req, res, next) => {
  try {
    let userCred = req.body;

    let { token, user } = await authenticate(userCred);

    res.cookie("token", token, cookieOptions);

    res.status(200).json({
      message: "user authenticated successfully",
      payload: user,
    });
  } catch (err) {
    next(err);
  }
});

//  Logout
userRoute.get("/logout", (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
  });

  res.status(200).json({ message: "logged out successfully" });
});

//  Change password (now protected)
userRoute.put("/change-password", authenticateToken, async (req, res, next) => {
  try {
    let { password, newpassword } = req.body;

    if (!password || !newpassword) {
      return res.status(400).json({ message: "password and newpassword required" });
    }

    if (newpassword.length < 6) {
      return res.status(400).json({ message: "new password must be at least 6 characters" });
    }

    let user = await UserTypeModel.findById(req.user.userId);
    if (!user) {
      return res.status(401).json({ message: "user not found" });
    }

    let isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "current password is incorrect" });
    }

    const hashed = await bcrypt.hash(newpassword, 10);

    user.password = hashed;
    await user.save();

    res.status(200).json({
      message: "password updated successfully",
    });
  } catch (err) {
    next(err);
  }
});

//  Refresh token
userRoute.post("/refresh", async (req, res) => {
  const token = req.cookies.token;

  if (!token) {
    return res.status(401).json({ message: "No token provided" });
  }

  try {
    const decoded = jwt.verify(token, process.env.SECRET_KEY);
    const user = await UserTypeModel.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    if (user.isActive === false) {
      return res.status(403).json({ message: "Account is blocked" });
    }

    const newToken = jwt.sign(
      { userId: user._id, role: user.role || "USER", email: user.email },
      process.env.SECRET_KEY,
      { expiresIn: "1h" }
    );

    res.cookie("token", newToken, cookieOptions);

    const userObj = user.toObject();
    delete userObj.password;
    delete userObj.failedAttempts;
    delete userObj.lockUntil;
    delete userObj.resetPasswordToken;
    delete userObj.resetPasswordExpires;

    res.status(200).json({
      message: "Token refreshed",
      payload: userObj,
    });
  } catch (err) {
    res.status(403).json({ message: "Invalid token" });
  }
});
