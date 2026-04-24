<template>
  <div class="container mt-4">
    <div class="row justify-content-center">
      <div class="col-md-8">
        <div class="card">
          <div class="card-header">
            <h3 class="mb-0">
              <i class="fas fa-flag me-2"></i>
              Submit a Report
            </h3>
          </div>
          <div class="card-body">
            <div class="alert alert-info" role="alert">
              <i class="fas fa-info-circle me-2"></i>
              Use this form to report inappropriate content, users, or ratings that violate our community guidelines.
            </div>

            <!-- Success Message -->
            <div v-if="submitted" class="alert alert-success" role="alert">
              <i class="fas fa-check-circle me-2"></i>
              <strong>Report submitted successfully!</strong> We'll review your report within 24-48 hours.
            </div>

            <!-- Error Messages -->
            <div v-if="submitError" class="alert alert-danger" role="alert">
              <i class="fas fa-exclamation-triangle me-2"></i>
              <strong>Submission failed:</strong> {{ submitError }}
            </div>

            <form @submit.prevent="handleSubmit" :class="{ 'was-validated': attemptedSubmit }">
              <!-- Report Type -->
              <div class="mb-3">
                <label for="reportType" class="form-label">Report Type <span class="text-danger">*</span></label>
                <select 
                  id="reportType" 
                  v-model="formData.rtype"
                  class="form-select"
                  :class="{ 'is-invalid': errors.rtype }"
                  required
                >
                  <option value="">Select report type</option>
                  <option v-for="(label, value) in reportTypeOptions" :key="value" :value="value">
                    {{ label }}
                  </option>
                </select>
                <div v-if="errors.rtype" class="invalid-feedback">
                  {{ errors.rtype }}
                </div>
              </div>

              <!-- Report Content -->
              <div class="mb-3">
                <label for="reportContent" class="form-label">Report Details <span class="text-danger">*</span></label>
                <textarea 
                  id="reportContent" 
                  v-model="formData.rcontent"
                  class="form-control" 
                  rows="5"
                  :class="{ 'is-invalid': errors.rcontent }"
                  placeholder="Please provide detailed information about what you are reporting and why..."
                  required
                  maxlength="1000"
                ></textarea>
                <div class="form-text d-flex justify-content-between">
                  <span>Please be as specific as possible. Include usernames, book titles, or other relevant details.</span>
                  <span class="text-muted">{{ formData.rcontent.length }}/1000</span>
                </div>
                <div v-if="errors.rcontent" class="invalid-feedback">
                  {{ errors.rcontent }}
                </div>
              </div>

              <!-- File Upload -->
              <div class="mb-3">
                <label for="proofFile" class="form-label">Evidence (Optional)</label>
                <input 
                  id="proofFile" 
                  type="file" 
                  class="form-control"
                  :class="{ 'is-invalid': errors.rproof }"
                  accept="image/*,.pdf,.doc,.docx,.txt"
                  @change="handleFileChange"
                >
                <div class="form-text">
                  Upload screenshots, documents, or other evidence to support your report (Max 10MB).
                </div>
                <div v-if="selectedFile" class="mt-2">
                  <small class="text-success">
                    <i class="fas fa-file me-1"></i>
                    Selected: {{ selectedFile.name }} ({{ formatFileSize(selectedFile.size) }})
                  </small>
                </div>
                <div v-if="errors.rproof" class="invalid-feedback">
                  {{ errors.rproof }}
                </div>
              </div>

              <!-- Submit Button -->
              <div class="d-grid gap-2">
                <button 
                  type="submit" 
                  class="btn btn-danger"
                  :disabled="isCreatingReport || submitted"
                >
                  <span v-if="isCreatingReport" class="spinner-border spinner-border-sm me-2" role="status"></span>
                  <i v-else class="fas fa-flag me-2"></i>
                  {{ isCreatingReport ? 'Submitting...' : 'Submit Report' }}
                </button>
                
                <!-- Reset button (only show after successful submission) -->
                <button 
                  v-if="submitted" 
                  type="button" 
                  class="btn btn-outline-secondary"
                  @click="resetForm"
                >
                  Submit Another Report
                </button>
              </div>
            </form>
          </div>
        </div>

        <!-- Community Guidelines -->
        <div class="card mt-4">
          <div class="card-header">
            <h5 class="mb-0">
              <i class="fas fa-shield-alt me-2"></i>
              Community Guidelines
            </h5>
          </div>
          <div class="card-body">
            <div class="row">
              <div class="col-md-6">
                <h6>What to Report:</h6>
                <ul class="list-unstyled">
                  <li><i class="fas fa-check text-success me-2"></i>Spam or fake content</li>
                  <li><i class="fas fa-check text-success me-2"></i>Harassment or bullying</li>
                  <li><i class="fas fa-check text-success me-2"></i>Inappropriate language</li>
                  <li><i class="fas fa-check text-success me-2"></i>Copyright violations</li>
                  <li><i class="fas fa-check text-success me-2"></i>Fake ratings or reviews</li>
                  <li><i class="fas fa-check text-success me-2"></i>Inappropriate user behavior</li>
                </ul>
              </div>
              <div class="col-md-6">
                <h6>Report Process:</h6>
                <ul class="list-unstyled">
                  <li><i class="fas fa-clock text-info me-2"></i>Reports are reviewed within 24-48 hours</li>
                  <li><i class="fas fa-user-shield text-info me-2"></i>All reports are kept confidential</li>
                  <li><i class="fas fa-gavel text-info me-2"></i>Actions are taken based on severity</li>
                  <li><i class="fas fa-envelope text-info me-2"></i>Updates sent via notifications</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, reactive, computed } from 'vue';
import { useReports, REPORT_TYPES, getReportTypeDisplayName } from '@/composables/useReports';

export default {
  name: 'Reports',
  setup() {
    // Composable
    const { 
      createReport, 
      isCreatingReport, 
      createReportError,
      validateReportData,
      validateFileUpload,
      formatFileSize
    } = useReports();

    // Form state
    const formData = reactive({
      rtype: '',
      rcontent: '',
      rproof: null
    });

    const selectedFile = ref(null);
    const errors = ref({});
    const attemptedSubmit = ref(false);
    const submitted = ref(false);
    const submitError = ref('');

    // Report type options for the dropdown
    const reportTypeOptions = computed(() => {
      const options = {};
      Object.values(REPORT_TYPES).forEach(type => {
        options[type] = getReportTypeDisplayName(type);
      });
      return options;
    });

    // Methods
    const handleFileChange = (event) => {
      const file = event.target.files[0];
      
      if (file) {
        const validation = validateFileUpload(file);
        
        if (!validation.isValid) {
          errors.value.rproof = validation.errors.join(', ');
          selectedFile.value = null;
          formData.rproof = null;
          // Clear the input
          event.target.value = '';
        } else {
          errors.value.rproof = '';
          selectedFile.value = file;
          formData.rproof = file;
        }
      } else {
        selectedFile.value = null;
        formData.rproof = null;
        errors.value.rproof = '';
      }
    };

    const validateForm = () => {
      const validation = validateReportData(formData);
      errors.value = validation.errors;
      return validation.isValid;
    };

    const handleSubmit = async () => {
      attemptedSubmit.value = true;
      submitError.value = '';
      
      // Validate form
      if (!validateForm()) {
        return;
      }

      try {
        // Create the report
        await createReport(formData);
        
        // Success
        submitted.value = true;
        submitError.value = '';
        
        // Scroll to top to show success message
        window.scrollTo({ top: 0, behavior: 'smooth' });
        
      } catch (error) {
        console.error('Report submission error:', error);
        
        // Handle different types of errors
        if (error.response?.data?.data?.message) {
          submitError.value = error.response.data.data.message;
        } else if (error.message) {
          submitError.value = error.message;
        } else {
          submitError.value = 'An unexpected error occurred. Please try again.';
        }
        
        // If it's a validation error from backend, try to map it to form fields
        if (error.response?.status === 400) {
          const errorMessage = error.response.data?.data?.message || '';
          if (errorMessage.includes('Report type')) {
            errors.value.rtype = errorMessage;
          } else if (errorMessage.includes('content')) {
            errors.value.rcontent = errorMessage;
          } else if (errorMessage.includes('file')) {
            errors.value.rproof = errorMessage;
          }
        }
      }
    };

    const resetForm = () => {
      // Reset form data
      formData.rtype = '';
      formData.rcontent = '';
      formData.rproof = null;
      
      // Reset other state
      selectedFile.value = null;
      errors.value = {};
      attemptedSubmit.value = false;
      submitted.value = false;
      submitError.value = '';
      
      // Clear file input
      const fileInput = document.getElementById('proofFile');
      if (fileInput) {
        fileInput.value = '';
      }
    };

    return {
      // Form data
      formData,
      selectedFile,
      errors,
      attemptedSubmit,
      submitted,
      submitError,
      
      // Computed
      reportTypeOptions,
      
      // Composable states
      isCreatingReport,
      createReportError,
      
      // Methods
      handleFileChange,
      handleSubmit,
      resetForm,
      formatFileSize,
    };
  },
};
</script>

<style scoped>
.card {
  box-shadow: 0 0.125rem 0.25rem rgba(0, 0, 0, 0.075);
  border: 1px solid rgba(0, 0, 0, 0.125);
}

.card-header {
  background-color: #f8f9fa;
  border-bottom: 1px solid rgba(0, 0, 0, 0.125);
}

.btn-danger {
  background-color: #dc3545;
  border-color: #dc3545;
}

.btn-danger:hover:not(:disabled) {
  background-color: #c82333;
  border-color: #bd2130;
}

.btn-danger:disabled {
  opacity: 0.6;
}

.alert {
  border-left: 4px solid;
}

.alert-info {
  border-left-color: #17a2b8;
}

.alert-success {
  border-left-color: #28a745;
}

.alert-danger {
  border-left-color: #dc3545;
}

.form-control:focus {
  border-color: #80bdff;
  box-shadow: 0 0 0 0.2rem rgba(0, 123, 255, 0.25);
}

.form-control.is-invalid {
  border-color: #dc3545;
}

.form-control.is-invalid:focus {
  border-color: #dc3545;
  box-shadow: 0 0 0 0.2rem rgba(220, 53, 69, 0.25);
}

.list-unstyled li {
  margin-bottom: 0.5rem;
}

.text-success {
  color: #28a745 !important;
}

.text-info {
  color: #17a2b8 !important;
}

.text-danger {
  color: #dc3545 !important;
}

.spinner-border-sm {
  width: 1rem;
  height: 1rem;
}

.was-validated .form-control:valid {
  border-color: #28a745;
}

.was-validated .form-control:valid:focus {
  box-shadow: 0 0 0 0.2rem rgba(40, 167, 69, 0.25);
}

@media (max-width: 768px) {
  .container {
    padding: 0 15px;
  }
  
  .card-body {
    padding: 1rem;
  }
}
</style>