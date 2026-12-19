import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { UserTypeModel } from "../models/UserTypeModel.js";
import { config } from "dotenv";
config();

//registration function 
export const register = async (userObj) => {
    //Create document
    const userDoc = new UserTypeModel(userObj);
    //validate for empty password 
    await userDoc.validate();
    //hash and replace plain password 
    userDoc.password = await bcrypt.hash(userDoc.password, 10)
    //save 
    const created = await userDoc.save();
    //convert documnet to object to remove password 
    const newUserObj = created.toObject();
    //remove password 
    delete newUserObj.password;
    //return user object without password
    return newUserObj;
}

//authenticate function
export const authenticate = async ({ email, password}) => {
    const user = await UserTypeModel.findOne({ email});
    if (!user) {
        const err = new Error("Invalid email or password");
        err.status = 401;
        throw err;
    }

    // check if account is locked
    if (user.lockUntil && user.lockUntil > Date.now()) {
        const err = new Error("Account is temporarily locked. Try again later");
        err.status = 403;
        throw err;
    }

    //compare password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
        // increase failed attempts
        user.failedAttempts = (user.failedAttempts || 0) + 1;

        // lock after 5 failed attempts for 30 minutes
        if (user.failedAttempts >= 5) {
            user.lockUntil = new Date(Date.now() + 30 * 60 * 1000);
            user.failedAttempts = 0;
        }

        await user.save();

        const err = new Error("Invalid email or password");
        err.status = 401;
        throw err;
    }

    //check is active status
    if (user.isActive === false) {
        const err = new Error("Your account is blocked.please contact Admin");
        err.status = 403;
        throw err;
    }

    // reset failed attempts on successful login
    if (user.failedAttempts > 0 || user.lockUntil) {
        user.failedAttempts = 0;
        user.lockUntil = null;
        await user.save();
    }

    //generate token
    const token = jwt.sign({ userId: user._id, role: user.role || "USER", email: user.email },
        process.env.SECRET_KEY, { expiresIn: "1h" });
    const userObj = user.toObject();
    delete userObj.password;
    delete userObj.failedAttempts;
    delete userObj.lockUntil;
    delete userObj.resetPasswordToken;
    delete userObj.resetPasswordExpires;

    return { token, user: userObj };
};
