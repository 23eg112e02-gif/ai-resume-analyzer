import pdfParse from "pdf-parse/lib/pdf-parse.js";
import mammoth from "mammoth";

export const extractTextFromBuffer = async (buffer, mimetype) => {
  try {
    if (!buffer) {
      throw new Error("No file buffer provided");
    }

    // PDF
    if (!mimetype || mimetype === "application/pdf") {
      const data = await pdfParse(buffer);
      return data.text || "";
    }

    // DOCX
    if (
      mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      mimetype === "application/msword"
    ) {
      const result = await mammoth.extractRawText({ buffer });
      return result.value || "";
    }

    // fallback try pdf
    const data = await pdfParse(buffer);
    return data.text || "";
  } catch (error) {
    console.error("Extraction Error:", error.message);
    throw new Error("Failed to extract text from file");
  }
};
