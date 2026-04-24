<template>
  <div class="container mt-4">
    <div class="row">
      <div class="col-12">
        <div class="d-flex justify-content-between align-items-center mb-4">
          <h1 class="h3">
            <i class="fas fa-flag text-warning me-2"></i>
            Report Management
          </h1>
          <div class="d-flex align-items-center gap-3">
            <div class="badge bg-info">
              {{ reportStats.total }} Total
            </div>
            <button class="btn btn-outline-primary btn-sm" @click="refetchReports">
              <i class="fas fa-sync-alt" :class="{ 'fa-spin': isRefreshing }"></i>
              Refresh
            </button>
          </div>
        </div>

        <div class="row mb-4">
          <div class="col-md-4">
            <div class="input-group">
              <span class="input-group-text">
                <i class="fas fa-filter"></i>
              </span>
              <select class="form-select" v-model="typeFilter" @change="resetPage">
                <option value="">All Types</option>
                <option value="user">User Reports</option>
                <option value="rating">Rating Reports</option>
                <option value="content">Content Reports</option>
                <option value="spam">Spam Reports</option>
                <option value="abuse">Abuse Reports</option>
                <option value="other">Other Reports</option>
              </select>
            </div>
          </div>
          <div class="col-md-4">
            <button class="btn btn-outline-secondary w-100" @click="clearFilters">
              <i class="fas fa-times me-1"></i>
              Clear Filters
            </button>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="d-flex justify-content-between align-items-center">
              <span>Reports ({{ reportStats.total }} total)</span>
            </div>
          </div>
          <div class="card-body p-0">
            <div v-if="isLoading && !reports?.length" class="text-center py-5">
              <div class="spinner-border text-primary" role="status">
                <span class="visually-hidden">Loading...</span>
              </div>
              <p class="mt-2">Loading reports...</p>
            </div>

            <div v-else-if="error" class="alert alert-danger">
              <i class="fas fa-exclamation-triangle me-2"></i>
              <strong>Error loading reports:</strong> {{ getErrorMessage(error) }}
              <button class="btn btn-sm btn-outline-danger ms-2" @click="refetchReports">
                Try Again
              </button>
            </div>

            <div v-else-if="!reports?.length" class="text-center py-5">
              <i class="fas fa-inbox fa-3x text-muted mb-3"></i>
              <h5 class="text-muted">No reports found</h5>
              <p class="text-muted">
                {{ hasFilters ? 'No reports match your current filters.' : 'No reports have been submitted yet.' }}
              </p>
              <button v-if="hasFilters" class="btn btn-outline-primary" @click="clearFilters">
                <i class="fas fa-times me-1"></i>
                Clear Filters
              </button>
            </div>

            <div v-else class="table-responsive">
              <table class="table table-hover mb-0">
                <thead class="table-light">
                  <tr>
                    <th scope="col">ID</th>
                    <th scope="col">Type</th>
                    <th scope="col">Reporter</th>
                    <th scope="col">Content Preview</th>
                    <th scope="col">Proof</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="report in reports" :key="report.rid">
                    <td>
                      <span class="badge bg-secondary">#{{ report.rid }}</span>
                    </td>
                    <td>
                      <span class="badge" :class="getTypeBadgeClass(report.rtype)">
                        {{ getReportTypeDisplayName(report.rtype) }}
                      </span>
                    </td>
                    <td>
                      <div>
                        <div class="fw-bold">{{ report.reporter_username || 'Unknown' }}</div>
                        <small class="text-muted">ID: {{ report.uid }}</small>
                      </div>
                    </td>
                    <td>
                      <div class="content-preview">
                        {{ truncateContent(report.rcontent) }}
                        <button v-if="report.rcontent && report.rcontent.length > 50"
                          class="btn btn-link btn-sm p-0 ms-1" @click="viewReport(report)">
                          Read more...
                        </button>
                      </div>
                    </td>
                    <td>
                      <span v-if="report.rproof" class="badge bg-info">
                        <i class="fas fa-image"></i> Image
                      </span>
                      <span v-else class="text-muted">
                        <i class="fas fa-minus"></i> None
                      </span>
                    </td>
                    <td>
                      <div class="btn-group" role="group">
                        <button class="btn btn-sm btn-outline-primary" @click="viewReport(report)" title="View Details">
                          <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-danger" @click="confirmDeleteReport(report)"
                          title="Delete Report" :disabled="isDeletingReport">
                          <i class="fas fa-trash"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="mt-4" v-if="normalizedPagination && normalizedPagination.totalPages > 0">
          <Pagination :current-page="normalizedPagination.currentPage" :total-pages="normalizedPagination.totalPages"
            :total-items="normalizedPagination.totalItems" @update:current-page="handlePageChange" />
        </div>
      </div>
    </div>

    <div class="modal fade" id="reportModal" :class="{ show: showReportModal }"
      :style="{ display: showReportModal ? 'block' : 'none' }" tabindex="-1" aria-labelledby="reportModalLabel"
      :aria-hidden="!showReportModal">
      <div class="modal-dialog modal-lg">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title" id="reportModalLabel">
              <i class="fas fa-flag me-2"></i>
              Report Details #{{ selectedReport?.rid }}
            </h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"
              @click="showReportModal = false"></button>
          </div>

          <div class="modal-body">
            <div v-if="isLoadingReportDetails" class="text-center py-4">
              <div class="spinner-border text-primary" role="status">
                <span class="visually-hidden">Loading report details...</span>
              </div>
              <p class="mt-2">Loading detailed information...</p>
            </div>

            <div v-else-if="reportDetailsError" class="alert alert-danger">
              <i class="fas fa-exclamation-triangle me-2"></i>
              <strong>Error loading details:</strong> {{ reportDetailsError }}
              <button class="btn btn-sm btn-outline-danger ms-2" @click="viewReport(selectedReport)">
                Retry
              </button>
            </div>

            <div v-else-if="selectedReport" class="report-details">
              <div class="row">
                <div class="col-md-6">
                  <h6><i class="fas fa-info-circle me-1"></i> Report Information</h6>
                  <table class="table table-sm table-borderless">
                    <tr>
                      <td><strong>Report ID:</strong></td>
                      <td><span class="badge">#{{ selectedReport.rid }}</span></td>
                    </tr>
                    <tr>
                      <td><strong>Type:</strong></td>
                      <td>
                        <span class="badge" :class="getTypeBadgeClass(selectedReport.rtype)">
                          {{ getReportTypeDisplayName(selectedReport.rtype) }}
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td><strong>Reporter:</strong></td>
                      <td>
                        <div>
                          <strong>{{ (selectedReportDetails || selectedReport).reporter_username || 'Unknown'
                            }}</strong>
                          <br>
                          <small class="text-muted">User ID: {{ selectedReport.uid }}</small>
                        </div>
                      </td>
                    </tr>
                    <tr v-if="selectedReportDetails?.created_at">
                      <td><strong>Submitted:</strong></td>
                      <td>
                        <div>
                          {{ formatDate(selectedReportDetails.created_at) }}
                          <br>
                          <small class="text-muted">{{ formatTime(selectedReportDetails.created_at) }}</small>
                        </div>
                      </td>
                    </tr>
                  </table>
                </div>

                <div class="col-md-6">
                  <h6><i class="fas fa-image me-1"></i> Proof Image</h6>
                  <div class="proof-image-container">
                    <div class="card">
                      <div class="card-body text-center p-3">
                        <div class="image-wrapper" v-if="!imageError">
                          <img :src="getProofImageUrl(selectedReport)"
                            :alt="selectedReport.rproof ? `Proof for report #${selectedReport.rid}` : 'No proof image'"
                            class="proof-image img-fluid" @error="imageError = true" />
                        </div>
                        <div v-else class="text-muted">
                          <i class="fas fa-image fa-3x mb-2"></i>
                          <p>Image not available</p>
                        </div>
                        <div class="mt-2">
                          <small class="text-muted">
                            {{ selectedReport.rproof ? selectedReport.rproof : 'No proof image provided' }}
                          </small>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div class="row mt-4">
                <div class="col-12">
                  <h6><i class="fas fa-comment-alt me-1"></i> Report Content</h6>
                  <div class="card">
                    <div class="card-body">
                      <p class="mb-0 text-break">{{ selectedReport.rcontent }}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-danger" @click="confirmDeleteReport(selectedReport)"
              :disabled="isLoadingReportDetails">
              <i class="fas fa-trash me-1"></i> Delete Report
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="modal fade" id="deleteModal" :class="{ show: showDeleteModal }"
      :style="{ display: showDeleteModal ? 'block' : 'none' }" tabindex="-1" aria-labelledby="deleteModalLabel"
      :aria-hidden="!showDeleteModal">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title" id="deleteModalLabel">
              <i class="fas fa-exclamation-triangle text-warning me-2"></i>
              Confirm Delete
            </h5>
          </div>
          <div class="modal-body">
            <p class="mb-2">Are you sure you want to delete report #{{ reportToDelete?.rid }}?</p>
            <div class="alert alert-warning small mb-0">
              <i class="fas fa-exclamation-triangle me-1"></i>
              <strong>Warning:</strong> This action cannot be undone. All associated data including proof files will be
              permanently deleted.
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showDeleteModal = false">
              <i class="fas fa-times me-1"></i> Cancel
            </button>
            <button type="button" class="btn btn-danger" @click="deleteReport" :disabled="isDeletingReport">
              <span v-if="isDeletingReport" class="spinner-border spinner-border-sm me-2"></span>
              <i v-else class="fas fa-trash me-1"></i>
              {{ isDeletingReport ? 'Deleting...' : 'Delete Report' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showReportModal || showDeleteModal" class="modal-backdrop fade show" @click="closeAllModals"></div>
  </div>
</template>

<script>
import { ref, computed } from 'vue';
import { useReports } from '@/composables/useReports';
import { adminReportsService } from '@/services/api.service';
import Pagination from '@/components/Pagination.vue';

const CONTENT_PREVIEW_LENGTH = 50;

export default {
  name: 'ReportManager',
  components: {
    Pagination
  },
  setup() {
    const { useReportsQuery, deleteReportSync, isDeletingReport, getReportTypeDisplayName } = useReports();

    const selectedReport = ref(null);
    const selectedReportDetails = ref(null);
    const isLoadingReportDetails = ref(false);
    const reportDetailsError = ref(null);
    const reportToDelete = ref(null);
    const showReportModal = ref(false);
    const showDeleteModal = ref(false);
    const typeFilter = ref('');
    const currentPage = ref(1);
    const itemsPerPage = ref(12);
    const isRefreshing = ref(false);
    const imageError = ref(false);

    const {
      data: reportsData,
      isLoading,
      error,
      refetch
    } = useReportsQuery(
      computed(() => currentPage.value),
      computed(() => itemsPerPage.value),
      computed(() => typeFilter.value?.trim() || null)
    );

    const reports = computed(() => reportsData.value?.reports || []);
    const pagination = computed(() => reportsData.value?.pagination || null);

    const normalizedPagination = computed(() => {
      const rawPagination = pagination.value;
      const currentReports = reports.value;

      if (!rawPagination) return null;

      const backendTotal = rawPagination.totalRecords || rawPagination.totalReports || 0;
      const currentPageNumber = rawPagination.page || rawPagination.currentPage || currentPage.value;
      const limit = rawPagination.limit || itemsPerPage.value;

      let actualTotalItems = backendTotal;
      let actualTotalPages = rawPagination.lastPage || rawPagination.totalPages || 0;

      if (backendTotal === 0 && currentReports?.length > 0) {
        if (currentReports.length === limit) {
          actualTotalItems = currentPageNumber * limit + 1;
          actualTotalPages = currentPageNumber + 1;
        } else {
          actualTotalItems = (currentPageNumber - 1) * limit + currentReports.length;
          actualTotalPages = currentPageNumber;
        }
      }

      return {
        currentPage: currentPageNumber,
        totalPages: actualTotalPages,
        totalItems: actualTotalItems,
        hasNextPage: currentPageNumber < actualTotalPages,
        hasPrevPage: currentPageNumber > 1,
      };
    });

    const reportStats = computed(() => ({
      total: normalizedPagination.value?.totalItems || 0,
    }));

    const hasFilters = computed(() => !!typeFilter.value);

    const refetchReports = async () => {
      isRefreshing.value = true;
      try {
        await refetch();
      } finally {
        isRefreshing.value = false;
      }
    };

    const resetPage = () => {
      currentPage.value = 1;
    };

    const clearFilters = () => {
      typeFilter.value = '';
      currentPage.value = 1;
    };

    const handlePageChange = (page) => {
      if (normalizedPagination.value && page >= 1 && page <= normalizedPagination.value.totalPages) {
        currentPage.value = page;
      }
    };

    const viewReport = async (report) => {
      try {
        selectedReport.value = report;
        selectedReportDetails.value = null;
        reportDetailsError.value = null;
        isLoadingReportDetails.value = true;
        imageError.value = false;
        showReportModal.value = true;

        const detailsResponse = await adminReportsService.fetchReport(report.rid);
        selectedReportDetails.value = detailsResponse;
      } catch (error) {
        reportDetailsError.value = getErrorMessage(error);
      } finally {
        isLoadingReportDetails.value = false;
      }
    };

    const confirmDeleteReport = (report) => {
      reportToDelete.value = report;
      showReportModal.value = false;
      showDeleteModal.value = true;
    };

    const deleteReport = async () => {
      if (!reportToDelete.value) return;

      try {
        await deleteReportSync(reportToDelete.value.rid);
        showDeleteModal.value = false;
        reportToDelete.value = null;
        await refetchReports();
      } catch (error) {
        alert('Error deleting report: ' + getErrorMessage(error));
      }
    };

    const closeAllModals = () => {
      showReportModal.value = false;
      showDeleteModal.value = false;
      selectedReport.value = null;
      selectedReportDetails.value = null;
      reportToDelete.value = null;
      reportDetailsError.value = null;
      imageError.value = false;
    };

    const getProofImageUrl = (report) => {
      return report?.proofUrl || report?.proofImageUrl || '/uploads/reports/default-report.png';
    };

    const truncateContent = (content, maxLength = CONTENT_PREVIEW_LENGTH) => {
      if (!content) return 'No content';
      if (content.length <= maxLength) return content;
      return content.substring(0, maxLength) + '...';
    };

    const formatDate = (dateString) => {
      if (!dateString) return 'N/A';
      try {
        return new Date(dateString).toLocaleDateString();
      } catch {
        return 'Invalid Date';
      }
    };

    const formatTime = (dateString) => {
      if (!dateString) return 'N/A';
      try {
        return new Date(dateString).toLocaleTimeString();
      } catch {
        return 'Invalid Time';
      }
    };

    const getTypeBadgeClass = (type) => {
      const classes = {
        user: 'bg-primary',
        rating: 'bg-info',
        content: 'bg-warning text-dark',
        spam: 'bg-danger',
        abuse: 'bg-danger',
        other: 'bg-secondary'
      };
      return classes[type] || 'bg-secondary';
    };

    const getErrorMessage = (error) => {
      if (typeof error === 'string') return error;
      return error?.message || error?.response?.data?.message || 'An unexpected error occurred';
    };

    return {
      reports,
      pagination,
      normalizedPagination,
      reportStats,
      selectedReport,
      selectedReportDetails,
      isLoadingReportDetails,
      reportDetailsError,
      reportToDelete,
      showReportModal,
      showDeleteModal,
      typeFilter,
      currentPage,
      itemsPerPage,
      isLoading,
      error,
      isDeletingReport,
      isRefreshing,
      hasFilters,
      imageError,

      refetchReports,
      resetPage,
      clearFilters,
      handlePageChange,
      viewReport,
      confirmDeleteReport,
      deleteReport,
      closeAllModals,
      getProofImageUrl,
      truncateContent,
      formatDate,
      formatTime,
      getTypeBadgeClass,
      getReportTypeDisplayName,
      getErrorMessage,
    };
  }
};
</script>

<style scoped>
.card {
  border: none;
  box-shadow: 0 0.125rem 0.25rem rgba(0, 0, 0, 0.075);
}

.card-header {
  background-color: #f8f9fa;
  border-bottom: 1px solid #dee2e6;
}

.table th {
  border-top: none;
  font-weight: 600;
  color: #495057;
}

.table td {
  vertical-align: middle;
}

.badge {
  font-size: 0.75em;
}

.btn-group .btn {
  margin: 0 1px;
}

.content-preview {
  max-width: 200px;
  word-wrap: break-word;
}

.modal-body .table td {
  border: none;
  padding: 0.25rem 0.5rem;
}

.modal-body .table td:first-child {
  width: 30%;
}

.spinner-border {
  width: 3rem;
  height: 3rem;
}

.table-responsive {
  border-radius: 0.375rem;
}

.text-break {
  word-break: break-word;
}

.report-details .table td {
  border: none;
  padding: 0.25rem 0.5rem;
  vertical-align: top;
}

.report-details .table td:first-child {
  width: 40%;
  font-weight: 500;
}

.modal-body .spinner-border {
  width: 2rem;
  height: 2rem;
}

.modal-body .alert {
  margin-bottom: 1rem;
}

.report-details .card {
  border: 1px solid rgba(0, 0, 0, 0.125);
  box-shadow: 0 0.125rem 0.25rem rgba(0, 0, 0, 0.075);
}

.report-details .card-body {
  padding: 1rem;
}

.report-details .text-break {
  word-break: break-word;
  white-space: pre-wrap;
}

.report-details h6 {
  color: #495057;
  font-weight: 600;
  margin-bottom: 1rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid #dee2e6;
}

.report-details .badge {
  font-size: 0.875em;
}

.proof-image-container {
  height: 100%;
}

.proof-image-container .card {
  height: 100%;
}

.proof-image-container .card-body {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: 200px;
}

.image-wrapper {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 150px;
  background-color: #f8f9fa;
  border-radius: 0.375rem;
  border: 1px solid #dee2e6;
}

.proof-image {
  max-width: 100%;
  max-height: 200px;
  object-fit: contain;
  border-radius: 0.25rem;
  box-shadow: 0 0.125rem 0.25rem rgba(0, 0, 0, 0.075);
}

.modal-body .text-center.py-4 {
  min-height: 200px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
}

.alert .btn-outline-danger {
  font-size: 0.875rem;
  padding: 0.25rem 0.5rem;
}

.modal {
  background-color: rgba(0, 0, 0, 0.5);
}

.modal-backdrop {
  background-color: rgba(0, 0, 0, 0.5);
}

@media (max-width: 768px) {
  .btn-group {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .table-responsive {
    font-size: 0.875rem;
  }

  .content-preview {
    max-width: 150px;
  }

  .d-flex.gap-3 {
    flex-direction: column;
    gap: 0.5rem !important;
  }

  .modal-dialog {
    margin: 0.5rem;
  }

  .report-details .table td:first-child {
    width: 35%;
  }

  .report-details .row .col-md-6 {
    margin-bottom: 1rem;
  }

  .proof-image-container .card-body {
    min-height: 150px;
  }

  .image-wrapper {
    min-height: 120px;
  }

  .proof-image {
    max-height: 150px;
  }
}

@media (max-width: 576px) {
  .container {
    padding: 0 10px;
  }

  .table-responsive {
    font-size: 0.8rem;
  }

  .btn-group .btn {
    padding: 0.25rem 0.5rem;
    font-size: 0.75rem;
  }

  .content-preview {
    max-width: 120px;
  }

  .proof-image-container .card-body {
    min-height: 120px;
  }

  .image-wrapper {
    min-height: 100px;
  }

  .proof-image {
    max-height: 120px;
  }
}
</style>
