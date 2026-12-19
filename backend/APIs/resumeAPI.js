import express from "express";
import { upload } from "../config/multer.js";
import { uploadToCloudinary } from "../config/CloudinaryUpload.js";
import { extractTextFromBuffer } from "../utils/extractText.js";
import { authenticateToken } from "../middleware/authMiddleware.js";
import { analyzeResume } from "../Services/aiService.js";
import Resume from "../models/Resume.js";

const router = express.Router();

router.post(
  "/upload",
  authenticateToken,
  upload.single("resume"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const { targetRole } = req.body;
      const userId = req.user.userId;

      // Extract text from resume
      const extractedText = await extractTextFromBuffer(req.file.buffer, req.file.mimetype);

      if (!extractedText || extractedText.trim().length < 50) {
        return res.status(400).json({ message: "Could not extract enough text from the resume" });
      }

      // Upload to Cloudinary
      const result = await uploadToCloudinary(req.file.buffer);

      // Real AI analysis
      const analysisResult = await analyzeResume(extractedText, targetRole || "General");

      // Save to DB
      const newResume = new Resume({
        user: userId,
        fileUrl: result.secure_url,
        extractedText,
        atsScore: analysisResult.atsScore,
        suggestions: analysisResult.suggestions,
        targetRole: targetRole || "General",
        jobMatchScore: analysisResult.jobMatchScore,
      });

      await newResume.save();

      res.status(200).json({
        success: true,
        message: "Resume uploaded & analyzed",
        data: newResume,
      });

    } catch (err) {
      console.error("UPLOAD ERROR:", err);
      res.status(500).json({ message: err.message });
    }
  }
);

// get user resume history
router.get("/history", authenticateToken, async (req, res) => {
  try {
    const resumes = await Resume.find({ user: req.user.userId })
      .sort({ createdAt: -1 })
      .select("-extractedText");

    res.status(200).json({
      success: true,
      data: resumes,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// get single resume
router.get("/:id", authenticateToken, async (req, res) => {
  try {
    const resume = await Resume.findOne({
      _id: req.params.id,
      user: req.user.userId,
    });

    if (!resume) {
      return res.status(404).json({ message: "Resume not found" });
    }

    res.status(200).json({
      success: true,
      data: resume,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
