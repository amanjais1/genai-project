import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
const API_BASE_URL = `${API_URL}/api/interview`;

// Generate interview report
export async function generateReport({ resumeFile, selfDescription, jobDescription }) {
  const formData = new FormData();
  formData.append("resume", resumeFile);
  formData.append("selfDescription", selfDescription);
  formData.append("jobDescription", jobDescription);

  try {
    const response = await axios.post(`${API_BASE_URL}/`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      withCredentials: true,
    });
    return response.data.interviewReport;
  } catch (error) {
    console.error("Error generating report:", error);
    throw error;
  }
}

// Fetch all interview reports for the current user
export async function getReports() {
  try {
    const response = await axios.get(`${API_BASE_URL}/`, {
      withCredentials: true,
    });
    return response.data.interviewReports;
  } catch (error) {
    console.error("Error fetching reports:", error);
    throw error;
  }
}

// Fetch details for a specific interview report
export async function getReportDetails(reportId) {
  try {
    const response = await axios.get(`${API_BASE_URL}/report/${reportId}`, {
      withCredentials: true,
    });
    return response.data.interviewReport;
  } catch (error) {
    console.error("Error fetching report details:", error);
    throw error;
  }
}

// Trigger PDF download for the resume of a specific report
export async function downloadResumePdf(reportId, jobTitle = "resume") {
  try {
    const response = await axios.post(`${API_BASE_URL}/resume/pdf/${reportId}`, {}, {
      responseType: "blob",
      withCredentials: true,
    });

    const file = new Blob([response.data], { type: "application/pdf" });
    const fileURL = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = fileURL;
    link.download = `${jobTitle.toLowerCase().replace(/\s+/g, "_")}_resume.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(fileURL);
    return true;
  } catch (error) {
    console.error("Error downloading resume PDF:", error);
    throw error;
  }
}

// Delete a specific interview report
export async function deleteReport(reportId) {
  try {
    const response = await axios.delete(`${API_BASE_URL}/report/${reportId}`, {
      withCredentials: true,
    });
    return response.data;
  } catch (error) {
    console.error("Error deleting report:", error);
    throw error;
  }
}
