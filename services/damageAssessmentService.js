import axios from 'axios';

const API_BASE_URL = 'http://192.168.18.145:8001';

/**
 * Assess damage for a single building image
 * @param {File} imageFile - The image file to assess
 * @param {string} buildingId - Optional building identifier
 * @returns {Promise<Object>} - Assessment results
 */
export const assessDamage = async (imageFile, buildingId = null) => {
  try {
    console.log('🔍 Requesting damage assessment for:', imageFile.name);
    
    const formData = new FormData();
    formData.append('file', imageFile);
    if (buildingId) {
      formData.append('building_id', buildingId);
    }
    
    const response = await axios.post(`${API_BASE_URL}/assess-damage/`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    
    console.log('✅ Damage assessment received:', response.data);
    return {
      success: true,
      data: response.data
    };
  } catch (error) {
    console.error('❌ Error assessing damage:', error);
    return {
      success: false,
      error: error.message,
      details: error.response?.data
    };
  }
};

/**
 * Assess damage for multiple building images
 * @param {Array<File>} imageFiles - Array of image files to assess
 * @returns {Promise<Object>} - Batch assessment results
 */
export const assessDamageBatch = async (imageFiles) => {
  try {
    console.log(`🔍 Requesting batch damage assessment for ${imageFiles.length} images...`);
    
    const formData = new FormData();
    imageFiles.forEach((file) => {
      formData.append('files', file);
    });
    
    const response = await axios.post(`${API_BASE_URL}/assess-damage-batch/`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    
    console.log('✅ Batch damage assessment received');
    return {
      success: true,
      data: response.data
    };
  } catch (error) {
    console.error('❌ Error in batch damage assessment:', error);
    return {
      success: false,
      error: error.message,
      details: error.response?.data
    };
  }
};

/**
 * Generate PDF report from assessment data
 * @param {Object} assessmentData - Complete assessment result
 * @returns {Promise<Blob>} - PDF file blob
 */
export const generatePDFReport = async (assessmentData) => {
  try {
    console.log('📄 Generating PDF report...');
    
    const response = await axios.post(`${API_BASE_URL}/generate-report/`, assessmentData, {
      responseType: 'blob',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    console.log('✅ PDF report generated');
    return {
      success: true,
      blob: response.data,
      filename: `damage_report_${Date.now()}.pdf`
    };
  } catch (error) {
    console.error('❌ Error generating PDF report:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

/**
 * Complete workflow: Assess damage and get PDF report in one call
 * @param {File} imageFile - The image file to assess
 * @param {string} buildingId - Optional building identifier
 * @returns {Promise<Blob>} - PDF file blob
 */
export const assessAndGenerateReport = async (imageFile, buildingId = null) => {
  try {
    console.log('🚀 Starting complete assessment + report workflow...');
    
    const formData = new FormData();
    formData.append('file', imageFile);
    if (buildingId) {
      formData.append('building_id', buildingId);
    }
    
    const response = await axios.post(`${API_BASE_URL}/assess-and-report/`, formData, {
      responseType: 'blob',
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    
    console.log('✅ Complete workflow finished successfully!');
    return {
      success: true,
      blob: response.data,
      filename: `damage_report_${buildingId || Date.now()}.pdf`
    };
  } catch (error) {
    console.error('❌ Error in complete workflow:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

/**
 * Download annotated image with bounding boxes
 * @param {string} filename - The filename of the annotated image
 * @returns {Promise<Blob>} - Image blob
 */
export const downloadAnnotatedImage = async (filename) => {
  try {
    console.log('📥 Downloading annotated image:', filename);
    
    const response = await axios.get(`${API_BASE_URL}/download-annotated/${filename}`, {
      responseType: 'blob'
    });
    
    console.log('✅ Annotated image downloaded');
    return {
      success: true,
      blob: response.data,
      filename: filename
    };
  } catch (error) {
    console.error('❌ Error downloading annotated image:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

/**
 * Test connection to the damage assessment server
 * @returns {Promise<boolean>} - Connection status
 */
export const testDamageAssessmentConnection = async () => {
  try {
    const response = await axios.get(`${API_BASE_URL}/ping/`);
    return response.data.status === 'ok';
  } catch (error) {
    console.error('❌ Damage assessment server connection failed:', error);
    return false;
  }
};

/**
 * Helper function to download a blob as a file
 * @param {Blob} blob - The blob to download
 * @param {string} filename - The filename for the download
 */
export const downloadBlob = (blob, filename) => {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
};

/**
 * Parse risk level to get display color and icon
 * @param {string} riskLevel - Risk level (LOW, MODERATE, HIGH, CRITICAL)
 * @returns {Object} - Display properties
 */
export const getRiskLevelDisplay = (riskLevel) => {
  const displays = {
    'LOW': {
      color: '#388e3c',
      backgroundColor: '#e8f5e9',
      icon: '🟢',
      label: 'Low Risk'
    },
    'MODERATE': {
      color: '#f57f17',
      backgroundColor: '#fff9c4',
      icon: '🟡',
      label: 'Moderate Risk'
    },
    'HIGH': {
      color: '#f57c00',
      backgroundColor: '#fff3e0',
      icon: '🟠',
      label: 'High Risk'
    },
    'CRITICAL': {
      color: '#d32f2f',
      backgroundColor: '#ffffff',
      icon: '🔴',
      label: 'Critical Risk'
    }
  };
  
  return displays[riskLevel] || displays['LOW'];
};

/**
 * Parse severity class to get display properties
 * @param {string} severityLabel - Severity label (No Damage, Minor, Moderate, Severe, Critical)
 * @returns {Object} - Display properties
 */
export const getSeverityDisplay = (severityLabel) => {
  const displays = {
    'No Damage': {
      color: '#4caf50',
      icon: '✓',
      label: 'No Damage'
    },
    'Minor': {
      color: '#ffeb3b',
      icon: '⚠️',
      label: 'Minor Damage'
    },
    'Moderate': {
      color: '#ff9800',
      icon: '⚠️',
      label: 'Moderate Damage'
    },
    'Severe': {
      color: '#f44336',
      icon: '🔴',
      label: 'Severe Damage'
    },
    'Critical': {
      color: '#9c27b0',
      icon: '🔴',
      label: 'Critical/Destroyed'
    },
    'UNCERTAIN': {
      color: '#757575',
      icon: '❓',
      label: 'Uncertain - Review Needed'
    }
  };
  
  return displays[severityLabel] || displays['UNCERTAIN'];
};

export default {
  assessDamage,
  assessDamageBatch,
  generatePDFReport,
  assessAndGenerateReport,
  downloadAnnotatedImage,
  testDamageAssessmentConnection,
  downloadBlob,
  getRiskLevelDisplay,
  getSeverityDisplay
};
