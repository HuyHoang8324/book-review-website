import { useQuery, useMutation, useQueryClient } from '@tanstack/vue-query';
import { computed, unref } from 'vue';
import { reportsService, adminReportsService } from '@/services/api.service';

// Report types that match backend schema
export const REPORT_TYPES = {
  USER: 'user',
  RATING: 'rating',
  CONTENT: 'content',
  SPAM: 'spam',
  ABUSE: 'abuse',
  OTHER: 'other',
};

export const getReportTypeDisplayName = (type) => {
  const displayNames = {
    [REPORT_TYPES.USER]: 'User Report',
    [REPORT_TYPES.RATING]: 'Rating Report',
    [REPORT_TYPES.CONTENT]: 'Content',
    [REPORT_TYPES.SPAM]: 'Spam',
    [REPORT_TYPES.ABUSE]: 'Abuse or Harassment',
    [REPORT_TYPES.OTHER]: 'Other',
  };
  return displayNames[type] || type;
};

export const validateReportData = (data) => {
  const errors = {};

  if (!data.rtype) {
    errors.rtype = 'Report type is required';
  } else if (!Object.values(REPORT_TYPES).includes(data.rtype)) {
    errors.rtype = 'Invalid report type';
  }

  if (!data.rcontent) {
    errors.rcontent = 'Report details are required';
  } else if (data.rcontent.trim().length < 10) {
    errors.rcontent = 'Report details must be at least 10 characters long';
  }

  return { isValid: Object.keys(errors).length === 0, errors };
};

export const validateFileUpload = (file) => {
  const maxSize = 10 * 1024 * 1024; // 10MB to match backend
  const allowedTypes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/gif',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
  ];
  const errors = [];

  if (file.size > maxSize) {
    errors.push('File size exceeds 10MB');
  }
  if (!allowedTypes.includes(file.type)) {
    errors.push('Invalid file type. Allowed: JPEG, PNG, GIF, PDF, DOC, DOCX, TXT');
  }

  return { isValid: errors.length === 0, errors };
};

export const formatReportForSubmission = (data) => {
  const formData = new FormData();
  formData.append('rtype', data.rtype);
  formData.append('rcontent', data.rcontent.trim());

  if (data.rproof && data.rproof instanceof File) {
    formData.append('rproof', data.rproof);
  }

  return formData;
};

// User report creation
export function useCreateReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (reportData) => {
      const formData = formatReportForSubmission(reportData);
      return reportsService.createReport(formData);
    },
    onSuccess: () => {
      // Invalidate admin reports if user has admin access
      queryClient.invalidateQueries({ queryKey: ['admin', 'reports'] });
    },
    onError: (error) => {
      console.error('Error creating report:', error);
    },
  });
}

// Admin report management - FIXED VERSION
export function useAdminReports() {
  const queryClient = useQueryClient();

  // FIXED: This now properly handles reactive parameters
  const useReportsQuery = (pageRef, limitRef, rtypeRef) => {
    return useQuery({
      queryKey: computed(() => [
        'admin',
        'reports',
        unref(pageRef),
        unref(limitRef),
        unref(rtypeRef),
      ]),
      queryFn: async () => {
        const page = unref(pageRef);
        const limit = unref(limitRef);
        const rtype = unref(rtypeRef);

        return await adminReportsService.fetchReports(page, limit, rtype);
      },
      staleTime: 2 * 60 * 1000, // 2 minutes
      keepPreviousData: true,
    });
  };

  // Fetch single report
  const useReportQuery = (rid) => {
    return useQuery({
      queryKey: ['admin', 'report', rid],
      queryFn: () => adminReportsService.fetchReport(rid),
      enabled: !!rid,
      staleTime: 2 * 60 * 1000,
    });
  };

  // Delete report mutation
  const deleteReportMutation = useMutation({
    mutationFn: (rid) => {
      return adminReportsService.deleteReport(rid);
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'reports'] });
    },
    onError: (error) => {
      console.error('Error deleting report:', error);
    },
  });

  return {
    // Query functions
    useReportsQuery,
    useReportQuery,

    // Mutations - Fixed to provide both async and sync versions
    deleteReport: deleteReportMutation.mutateAsync,
    deleteReportSync: deleteReportMutation.mutate,

    // Mutation states
    isDeletingReport: deleteReportMutation.isPending,
    deleteReportError: deleteReportMutation.error,
  };
}

// Utility functions
export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export const formatReportDate = (dateString) => {
  const date = new Date(dateString);
  return {
    date: date.toLocaleDateString(),
    time: date.toLocaleTimeString(),
    full: date.toLocaleString(),
  };
};

// Transform backend report data to frontend format
export const transformReportData = (backendReport) => {
  return {
    id: backendReport.rid,
    type: backendReport.rtype,
    content: backendReport.rcontent,
    proofFile: backendReport.rproof,
    reporterUsername: backendReport.reporter_username,
    createdAt: backendReport.created_at || new Date().toISOString(),
    // Add more transformations as needed based on your backend response
  };
};

// Main composable that combines everything
export function useReports() {
  const createReport = useCreateReport();
  const adminReports = useAdminReports();

  return {
    // User functions
    createReport: createReport.mutateAsync,
    createReportSync: createReport.mutate,
    isCreatingReport: createReport.isPending,
    createReportError: createReport.error,

    // Admin functions - spread the admin functions
    ...adminReports,

    // Utilities
    REPORT_TYPES,
    getReportTypeDisplayName,
    validateReportData,
    validateFileUpload,
    formatFileSize,
    formatReportDate,
    transformReportData,
  };
}

// Default export
export default useReports;
