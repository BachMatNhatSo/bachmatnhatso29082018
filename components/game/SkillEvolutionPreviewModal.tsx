import React from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Skill, Ability } from '../../types';

interface SkillEvolutionPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  oldSkill: Skill | null;
  newSkill: Skill | null;
}

const AbilityDisplay: React.FC<{ ability: Ability }> = ({ ability }) => (
    <div className="p-2 bg-black/30 rounded-md">
        <h5 className="font-semibold text-sm text-white">{ability.name}</h5>
        <p className="text-xs text-gray-400">{ability.description}</p>
    </div>
);

const SkillColumn: React.FC<{ title: string; skill: Skill; theme: 'old' | 'new' }> = ({ title, skill, theme }) => {
    const themeClasses = {
        old: {
            border: 'border-gray-600',
            headerBg: 'bg-gray-800/50',
            headerText: 'text-gray-300'
        },
        new: {
            border: 'border-amber-500',
            headerBg: 'bg-amber-800/50',
            headerText: 'text-amber-300'
        }
    };
    
    return (
        <div className={`flex-1 p-3 rounded-lg border-2 ${themeClasses[theme].border} bg-black/20 flex flex-col`}>
            <h4 className={`text-lg font-bold text-center p-2 rounded-md mb-3 flex-shrink-0 ${themeClasses[theme].headerBg} ${themeClasses[theme].headerText}`}>{title}</h4>
            <div className="flex-grow min-h-0 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                <div>
                    <h5 className="font-bold text-base text-white">{skill.name}</h5>
                    <p className="text-sm text-gray-300 italic">{skill.description}</p>
                </div>
                <div className="space-y-2 pt-2 border-t border-white/10">
                    {skill.abilities.map(ability => <AbilityDisplay key={ability.name} ability={ability} />)}
                </div>
            </div>
        </div>
    );
};


const SkillEvolutionPreviewModal: React.FC<SkillEvolutionPreviewModalProps> = ({ isOpen, onClose, onConfirm, oldSkill, newSkill }) => {
  
  if (!isOpen || !oldSkill || !newSkill) return null;

  return (
     <div 
      className="fixed inset-0 bg-black bg-opacity-80 z-50 flex justify-center items-center p-4 animate-fade-in-fast"
      onClick={onClose}
    >
      <div 
        className="bg-gradient-to-br from-fuchsia-800/20 to-indigo-900/40 backdrop-blur-xl border-2 border-[#e02585] shadow-[0_0_40px_rgba(224,37,133,0.5),inset_0_0_20px_rgba(224,37,133,0.3)] rounded-2xl w-full max-w-4xl h-[90vh] my-auto flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex-shrink-0 p-6 text-center border-b-2 border-[#e02585]/30">
            <h2 className="text-3xl font-bold text-white font-rajdhani tracking-wider" style={{textShadow: '0 0 12px rgba(224, 37, 133, 0.9)'}}>
                Kết Quả Tiến Hóa
            </h2>
             <p className="text-sm text-gray-300 mt-1">Xem lại sự thay đổi và quyết định có chấp nhận phiên bản mới của kỹ năng không.</p>
        </header>
        
        <main className="flex-grow min-h-0 flex flex-col sm:flex-row gap-4 p-4">
          <SkillColumn title="Phiên Bản Cũ" skill={oldSkill} theme="old" />
          <SkillColumn title="Phiên Bản Mới" skill={newSkill} theme="new" />
        </main>

        <footer className="p-4 border-t-2 border-[#e02585]/30 flex-shrink-0 bg-black/20">
          <div className="flex flex-col sm:flex-row-reverse gap-4 max-w-md mx-auto">
            <Button onClick={onConfirm} variant="primary">Chấp Nhận Tiến Hóa</Button>
            <Button onClick={onClose} variant="secondary">Hủy Bỏ</Button>
          </div>
        </footer>
      </div>
       <style>{`
        .custom-scrollbar {
            scrollbar-width: thin;
            scrollbar-color: #e02585 #120c18;
        }
        .custom-scrollbar::-webkit-scrollbar { width: 8px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: rgba(0,0,0,0.2); border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background-color: #e02585; border-radius: 10px; border: 2px solid transparent; background-clip: content-box; }
        @keyframes fade-in-fast { from { opacity: 0; } to { opacity: 1; } }
        .animate-fade-in-fast { animation: fade-in-fast 0.3s ease-out forwards; }
      `}</style>
    </div>
  );
};

export default SkillEvolutionPreviewModal;
