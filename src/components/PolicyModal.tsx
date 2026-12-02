import React from 'react';
import { X } from 'lucide-react';

export type PolicyType = 'return' | 'shipping' | 'terms' | null;

interface PolicyModalProps {
  policy: PolicyType;
  onClose: () => void;
}

export function PolicyModal({ policy, onClose }: PolicyModalProps) {
  if (!policy) return null;

  const content = {
    return: {
      title: 'Chính sách đổi trả thực phẩm tươi sống',
      sections: [
        {
          heading: '1. Cam kết chất lượng khi nhận hàng',
          body: 'Khách hàng được quyền kiểm tra trực tiếp tình trạng bao bì, độ tươi ngon, màu sắc và khối lượng thực phẩm ngay khi nhân viên Thùy Vân Food giao hàng.',
        },
        {
          heading: '2. Điều kiện đổi trả miễn phí 100%',
          body: 'Đổi mới hoặc hoàn tiền ngay lập tức nếu sản phẩm bị sai quy cách đặt hàng, rách bao bì hút chân không, không đạt độ tươi tiêu chuẩn hoặc có sai lệch về trọng lượng.',
        },
        {
          heading: '3. Thời gian tiếp nhận phản hồi',
          body: 'Vui lòng liên hệ hotline 0909 688 345 hoặc Zalo trong vòng 2 giờ kể từ thời điểm nhận hàng kèm hình ảnh thực tế để được hỗ trợ xử lý nhanh nhất.',
        },
      ],
    },
    shipping: {
      title: 'Chính sách giao hàng nội thành & khu vực lân cận',
      sections: [
        {
          heading: '1. Khung giờ giao hàng linh hoạt',
          body: 'Đơn sỉ quán ăn & nhà hàng giao sáng sớm từ 05:00 – 07:30. Đơn hộ gia đình giao nhanh trong vòng 1 – 2 giờ từ 07:30 – 19:00 mỗi ngày.',
        },
        {
          heading: '2. Biểu phí giao hàng minh bạch',
          body: 'Miễn phí giao hàng nội thành cho đơn hàng từ 500.000đ trở lên. Đơn dưới 500.000đ áp dụng mức phí hỗ trợ đồng giá 25.000đ.',
        },
        {
          heading: '3. Bảo quản lạnh chuyên dụng',
          body: 'Toàn bộ thịt heo, thịt gà, thịt bò được vận chuyển trong thùng giữ nhiệt 0–4°C, đảm bảo giữ trọn độ tươi ngon đến tận bếp.',
        },
      ],
    },
    terms: {
      title: 'Điều khoản sử dụng dịch vụ Thùy Vân Food',
      sections: [
        {
          heading: '1. Phạm vi cung cấp',
          body: 'Công Ty TNHH Thương Mại Dịch Vụ Thuỳ Vân Food cung cấp thực phẩm tươi sống bán lẻ cho hộ gia đình và bán sỉ theo hợp đồng/đơn hàng cho quán ăn, bếp ăn, nhà hàng.',
        },
        {
          heading: '2. Giá bán và xác nhận đơn hàng',
          body: 'Giá bán lẻ hiển thị công khai theo đơn vị tính (kg, khay, con, thùng). Giá sỉ áp dụng cho khách hàng quán ăn/nhà hàng đặt số lượng định kỳ theo báo giá thỏa thuận.',
        },
        {
          heading: '3. Bảo mật thông tin khách hàng',
          body: 'Thông tin họ tên, số điện thoại và địa chỉ giao hàng chỉ được sử dụng cho mục đích giao nhận đơn hàng và chăm sóc khách hàng của Thùy Vân Food.',
        },
      ],
    },
  }[policy];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#132A1E]/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="bg-[#FDFCF8] border border-[#E5E0D5] rounded-2xl max-w-lg w-full overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#E5E0D5] flex items-center justify-between bg-white">
          <h2 className="font-display text-lg font-bold text-[#132A1E]">
            {content.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg hover:bg-[#F2EFE7] cursor-pointer"
            aria-label="Đóng chính sách"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 space-y-4 text-sm text-[#3D4B41] leading-relaxed">
          {content.sections.map((s) => (
            <div key={s.heading} className="space-y-1">
              <h3 className="font-semibold text-[#132A1E]">{s.heading}</h3>
              <p>{s.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
