
import React, { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import TextareaField from '../ui/TextareaField';

interface WandInstructionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (instruction: string) => void;
  selectedText: string;
  isLoading: boolean;
}

const WandInstructionModal: React.FC<WandInstructionModalProps> = ({ isOpen, onClose, onSubmit, selectedText, isLoading }) => {
  const [instruction, setInstruction] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setInstruction(''); // Reset on close
    }
  }, [isOpen]);

  const handleSubmit = () => {
    onSubmit(instruction);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Chỉ Thị Cho Đũa Thần">
      <div className="space-y-4">
        <p className="text-sm text-[#a08cb6]">AI sẽ mở rộng ý tưởng bạn đã chọn. Hãy thêm yêu cầu cụ thể để AI thực hiện theo ý muốn của bạn.</p>
        
        <div>
          <label className="block text-sm font-medium text-[#e8dff5] mb-2">Đoạn văn bản được chọn:</label>
          <div className="bg-black/30 p-3 rounded-lg border border-white/20 max-h-28 overflow-y-auto custom-scrollbar">
            <p className="text-white italic">"{selectedText}"</p>
          </div>
        </div>
        
        <TextareaField
          id="wand-instruction"
          label="Yêu cầu của bạn (Tùy chọn)"
          placeholder="Ví dụ: 'Hãy mô tả chi tiết hơn về kiến trúc của nơi này', 'Thêm yếu tố kinh dị vào đoạn này', 'Viết theo phong cách văn học cổ điển'..."
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          rows={3}
          disabled={isLoading}
        />
        
        <div className="flex flex-col sm:flex-row-reverse gap-4 pt-2">
          <Button onClick={handleSubmit} disabled={isLoading}>
            {isLoading ? 'Đang suy tư...' : 'Thực Hiện'}
          </Button>
          <Button onClick={onClose} variant="secondary" disabled={isLoading}>
            Hủy
          </Button>
        </div>
      </div>
       <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background-color: #633aab; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background-color: #e02585; }
      `}</style>
    </Modal>
  );
};

export default WandInstructionModal;
