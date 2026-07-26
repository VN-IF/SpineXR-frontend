import type { TrialMessageKey } from './en';

export const vi: Record<TrialMessageKey, string> = {
  workspaceTitle: 'Dùng thử X-quang cột sống',
  workspaceSubtitle: 'Tải ảnh X-quang cột sống để sàng lọc có hỗ trợ AI.',
  languageLabel: 'Ngôn ngữ',
  newImage: 'Ảnh mới',

  disclaimer:
    'Mọi kết quả từ SpineXR chỉ mang tính hỗ trợ tham khảo, không thay thế chẩn đoán của bác sĩ. Bác sĩ có trách nhiệm kiểm tra và xác nhận toàn bộ kết quả trước khi đưa ra quyết định lâm sàng.',

  uploadTitle: 'Chọn ảnh X-quang',
  uploadPrompt: 'Kéo ảnh vào đây, hoặc',
  uploadChoose: 'Chọn ảnh',
  uploadFormats: 'Chỉ JPEG hoặc PNG, tối đa 50 MB. Không chấp nhận DICOM.',
  uploadDeidNotice:
    'Ảnh được ẩn danh ngay trên trình duyệt trước khi phân tích — dữ liệu bệnh nhân không rời khỏi thiết bị khi chưa che.',

  deidTitle: 'Xoá thông tin bệnh nhân',
  deidInstructions:
    'Kéo một hộp phủ lên mọi chữ in trên ảnh (tên, mã bệnh nhân, ngày sinh) để bôi đen. Các hộp sẽ được che vĩnh viễn trước khi tải lên.',
  deidWarning:
    'Hệ thống KHÔNG tự phát hiện chữ. Hãy tự kiểm tra TOÀN BỘ ảnh và bôi đen mọi thông tin định danh bệnh nhân trước khi phân tích.',
  deidClear: 'Xoá các hộp',
  deidConfirm: 'Che & phân tích',
  deidSkip: 'Không có gì cần che — phân tích',
  deidCancel: 'Huỷ',
  deidBoxes: 'hộp che',
  deidClickToRemove: 'Bấm vào một hộp để xoá.',

  errDicom: 'Không chấp nhận file DICOM. Vui lòng xuất ảnh JPEG hoặc PNG trước.',
  errUnsupported: 'File không hỗ trợ. Vui lòng chọn ảnh JPEG hoặc PNG.',
  errTooLarge: 'Ảnh vượt quá giới hạn 50 MB.',
  errRead: 'Không đọc được file ảnh.',

  analyzing: 'Đang phân tích ảnh…',
  errDeidIncident:
    'Ảnh bị từ chối vì phát hiện có thể còn thông tin bệnh nhân. Vui lòng che lại và thử lại.',
  errTimeout: 'Dịch vụ AI quá thời gian chờ. Vui lòng thử lại.',
  errInference: 'Phân tích AI thất bại. Vui lòng thử lại.',
  errInferGeneric: 'Có lỗi trong quá trình phân tích. Vui lòng thử lại.',
  retry: 'Thử lại',

  tabFindings: 'Tổn thương',
  tabChat: 'Hỏi đáp',
  tabReport: 'Báo cáo',

  noFindings: 'Không phát hiện bất thường.',
  lowConfidenceWarning: 'Độ tin cậy thấp — vui lòng xem xét kỹ.',

  chatPlaceholder: 'Hỏi về các tổn thương này…',
  chatSend: 'Gửi',
  chatEmpty: 'Hãy hỏi trợ lý về các tổn thương.',
  chatPiiWarning: 'Không nhập thông tin định danh bệnh nhân (tên, mã, số điện thoại…).',
  chatError: 'Trợ lý không thể trả lời.',

  reportGenerate: 'Tạo báo cáo nháp',
  reportGenerating: 'Đang tạo…',
  reportRegenerate: 'Tạo lại',
  reportEmpty: 'Tạo báo cáo nháp từ các tổn thương.',
  reportVerdict: 'Nhận định',
  reportCopy: 'Sao chép',
  reportCopied: 'Đã sao chép',
  reportExportPdf: 'Xuất PDF',
  reportExportWord: 'Xuất Word',
  reportError: 'Không tạo được báo cáo. Vui lòng thử lại.',
  reportDocTitle: 'Báo cáo nháp SpineXR',

  feedbackTitle: 'Đánh giá lần dùng thử',
  feedbackRatingLabel: 'Kết quả hữu ích ở mức nào?',
  feedbackCommentLabel: 'Nhận xét (không bắt buộc)',
  feedbackCommentPlaceholder: 'Điều gì tốt hoặc cần cải thiện?',
  feedbackPiiWarning: 'Không nhập bất kỳ thông tin bệnh nhân nào ở đây.',
  feedbackSubmit: 'Gửi đánh giá',
  feedbackSubmitting: 'Đang gửi…',
  feedbackSuccess: 'Cảm ơn phản hồi của bạn!',
  feedbackError: 'Không gửi được đánh giá. Vui lòng thử lại.',
  feedbackOpen: 'Gửi đánh giá',
  close: 'Đóng',
};
