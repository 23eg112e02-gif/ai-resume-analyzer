import { config } from 'dotenv';
import exp from 'express';
import { connect } from 'mongoose'
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { userRoute } from './APIs/userAPI.js';
import resumeRoute from './APIs/resumeAPI.js';
import cookieParser from "cookie-parser";

config();
//port
const PORT = process.env.PORT || 3000;
const isProd = process.env.NODE_ENV === 'production';

const app = exp();

// security headers
app.use(helmet());

//cors
const allowedOrigins = process.env.FRONTEND_URL 
  ? [process.env.FRONTEND_URL, "http://localhost:5173"]
  : ["http://localhost:5173"];

app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));

// rate limiters
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { message: "Too many requests, try again later" }
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { message: "Too many login attempts, try again later" }
});

const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 15,
  message: { message: "Upload limit reached, try again later" }
});

app.use(generalLimiter);

//body parser
app.use(exp.json({ limit: '10mb' }));
app.use(exp.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser())

// routes with specific limiters
app.use('/user-api/authenticate', loginLimiter);
app.use('/resume-api/upload', uploadLimiter);

//routes
app.use('/user-api', userRoute);
app.use('/resume-api', resumeRoute);

// health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

//connect to DB 
const connectDB = async () => {
  try {
   await connect(process.env.DB_URL)
    console.log("Connected To DataBase succesfully")
    // server listen port
    app.listen(process.env.PORT || PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    })

  } catch (err) {
    console.log("error Occured while connecting to DataBase", err)
  }
}

//calling 
connectDB();

//dealing with invalid path
//after checking all the pathsi.e APIs then if not match come to here
app.use((req, res, next) => {
  console.log(req.url);
  res.json({ message: `${req.url} is Invalid path` })
});


app.use((err, req, res, next) => {

  console.log("Error name:", err.name);
  console.log("Error code:", err.code);
  console.log("Full error:", err);

  // mongoose validation error
  if (err.name === "ValidationError") {
    return res.status(400).json({
      message: "error occurred",
      error: err.message,
    });
  }

  // mongoose cast error
  if (err.name === "CastError") {
    return res.status(400).json({
      message: "error occurred",
      error: err.message,
    });
  }

  const errCode = err.code ?? err.cause?.code ?? err.errorResponse?.code;
  const keyValue = err.keyValue ?? err.cause?.keyValue ?? err.errorResponse?.keyValue;

  if (errCode === 11000) {
    const field = Object.keys(keyValue)[0];
    const value = keyValue[field];
    return res.status(409).json({
      message: "error occurred",
      error: `${field} "${value}" already exists`,
    });
  }

  // HANDLE CUSTOM ERRORS
  if (err.status) {
    return res.status(err.status).json({
      message: "error occurred",
      error: err.message,
    });
  }

  // default server error
  res.status(500).json({
    message: "error occurred",
    error: "Server side error",
  });
});
