import React, { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import TextareaField from '../ui/TextareaField';
import { Skill } from '../../types';

interface SkillEvolutionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEvolve: (skill: Skill, directive: string) => void;
  skill: Skill | null;
  isLoading: boolean;
}

const SkillEvolutionModal: React.FC<SkillEvolutionModalProps> = ({ isOpen, onClose, onEvolve, skill, isLoading }) => {
  const [directive, setDirective] = useState('');
  const [evolutionType, setEvolutionType] = useState<'guided' | 'freestyle'>('guided');

  useEffect(() => {
    if (!isOpen) {
      setDirective('');
      setEvolutionType('guided');
    }
  }, [isOpen]);

  if (!isOpen || !skill) return null;

  const handleEvolve = () => {
    onEvolve(skill, evolutionType === 'guided' ? directive : '');
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Tiến Hóa Kỹ Năng: ${skill.name}`}>
      <div className="space-y-6">
        <div>
            <p className="text-gray-300 mb-4">Chọn phương thức tiến hóa cho kỹ năng của bạn. AI sẽ tạo ra một phiên bản nâng cấp dựa trên lựa chọn và bối cảnh hiện tại.</p>
            <div className="grid grid-cols-2 gap-2 bg-black/20 p-1 rounded-lg">
                <button
                    onClick={() => setEvolutionType('guided')}
                    className={`px-2 py-1.5 text-xs font-bold rounded-md transition-all duration-300 ${evolutionType === 'guided' ? 'bg-[#e02585] text-white' : 'bg-gray-700/50 text-gray-300 hover:bg-gray-600/50'}`}
                >
                    Định Hướng Tiến Hóa
                </button>
                <button
                    onClick={() => setEvolutionType('freestyle')}
                    className={`px-2 py-1.5 text-xs font-bold rounded-md transition-all duration-300 ${evolutionType === 'freestyle' ? 'bg-[#e02585] text-white' : 'bg-gray-700/50 text-gray-300 hover:bg-gray-600/50'}`}
                >
                    Tự Do Tiến Hóa
                </button>
            </div>
        </div>

        {evolutionType === 'guided' ? (
            <div className="animate-fade-in-fast">
                 <TextareaField
                    id="evolution-directive"
                    label="Chỉ Thị Tiến Hóa (Tùy chọn)"
                    placeholder="VD: 'Kết hợp với ma thuật bóng tối', 'Tăng tốc độ và sát thương chí mạng', 'Phát triển dựa trên trận chiến với Huyết Quỷ gần đây'... Nếu để trống, AI sẽ tự do phát triển."
                    value={directive}
                    onChange={(e) => setDirective(e.target.value)}
                    rows={4}
                    disabled={isLoading}
                />
            </div>
        ) : (
            <div className="p-4 bg-black/20 rounded-lg text-center animate-fade-in-fast">
                <p className="text-sm text-gray-300">AI sẽ tự động nâng cấp kỹ năng này dựa trên các sự kiện gần đây, chỉ số hiện tại và bối cảnh thế giới để tạo ra một kết quả bất ngờ và hợp lý.</p>
            </div>
        )}

        <div className="flex flex-col sm:flex-row-reverse gap-4 pt-2">
           <Button onClick={handleEvolve} disabled={isLoading}>
            {isLoading ? 'Đang Tiến Hóa...' : 'Bắt Đầu Tiến Hóa'}
          </Button>
          <Button onClick={onClose} variant="secondary" disabled={isLoading}>
            Hủy
          </Button>
        </div>
      </div>
       <style>{`
        @keyframes fade-in-fast {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .animate-fade-in-fast {
          animation: fade-in-fast 0.3s ease-out forwards;
        }
      `}</style>
    </Modal>
  );
};

export default SkillEvolutionModal;
