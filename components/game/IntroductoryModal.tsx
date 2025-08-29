
import React, { useState, useEffect, useRef } from 'react';
import { WorldCreationState, NarrativePerspective } from '../../types';
import Button from '../ui/Button';
import TextareaField from '../ui/TextareaField';
import Modal from '../ui/Modal';
import WandInstructionModal from '../world-creator/WandInstructionModal';
import ConfirmationModal from '../ui/ConfirmationModal';
import { useSettings } from '../../hooks/useSettings';
import { SparklesIcon } from '../icons/SparklesIcon';
import { WandIcon } from '../icons/WandIcon';
import { GoogleGenAI } from '@google/genai';

interface IntroductoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  worldContext: WorldCreationState;
  confirmText: string;
  onSave?: (newContext: WorldCreationState) => void;
  settingsHook?: ReturnType<typeof useSettings>;
}

const LoadingOverlay: React.FC = () => (
    <div className="absolute inset-0 bg-[#120c18]/80 backdrop-blur-sm rounded-lg flex flex-col items-center justify-center z-10 animate-fade-in-fast">
      <svg className="animate-spin h-8 w-8 text-[#e02585]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
      <p className="text-white font-semibold text-lg mt-3">AI đang viết lại...</p>
      <p className="text-sm text-gray-400">Vui lòng chờ trong giây lát.</p>
    </div>
);

const IntroductoryModal: React.FC<IntroductoryModalProps> = ({ 
  isOpen, 
  onClose, 
  worldContext, 
  confirmText, 
  onSave, 
  settingsHook 
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editableContext, setEditableContext] = useState<WorldCreationState>(worldContext);
  const [isSaveConfirmOpen, setIsSaveConfirmOpen] = useState(false);

  // States for AI generation
  const [isDescriptionLoading, setIsDescriptionLoading] = useState(false);
  const [isBioLoading, setIsBioLoading] = useState(false);

  // States for Wand modals
  const [wandTarget, setWandTarget] = useState<'description' | 'biography' | null>(null);
  const [selectedText, setSelectedText] = useState('');
  const [selectionIndices, setSelectionIndices] = useState<{ start: number, end: number } | null>(null);
  const [isWandInstructionOpen, setIsWandInstructionOpen] = useState(false);
  const [isWandPreviewOpen, setIsWandPreviewOpen] = useState(false);
  const [wandSuggestion, setWandSuggestion] = useState('');
  const [isWandLoading, setIsWandLoading] = useState(false);

  const descriptionTextareaRef = useRef<HTMLTextAreaElement>(null);
  const biographyTextareaRef = useRef<HTMLTextAreaElement>(null);

  // New robust cleanup function for the entire wand session
  const cleanupWandSession = () => {
    setIsWandPreviewOpen(false);
    setIsWandInstructionOpen(false);
    setSelectedText('');
    setWandSuggestion('');
    setWandTarget(null);
    setSelectionIndices(null);
  };

  useEffect(() => {
    // Sync local state with prop when modal opens or world context changes
    if (isOpen) {
      setEditableContext(worldContext);
    }
  }, [worldContext, isOpen]);

  const handleTextSelection = (target: 'description' | 'biography') => {
    const ref = target === 'description' ? descriptionTextareaRef : biographyTextareaRef;
    if (ref.current) {
        const { selectionStart, selectionEnd } = ref.current;
        const text = ref.current.value.substring(
            selectionStart,
            selectionEnd
        );
        setSelectedText(text);
        if (selectionStart !== selectionEnd) {
            setSelectionIndices({ start: selectionStart, end: selectionEnd });
        } else {
            setSelectionIndices(null);
        }
    }
  };

  const callGeminiApi = async (prompt: string): Promise<string> => {
    if (!settingsHook?.geminiService) {
      throw new Error("Dịch vụ AI chưa sẵn sàng.");
    }
    const response = await settingsHook.geminiService.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
    });
    return response.text;
  };
  
  // --- AI Support Logic (copied and adapted from WorldCreator forms) ---
  const handleGenerateDescription = async () => {
      setIsDescriptionLoading(true);
      let prompt = `Bạn là một AI biên kịch và xây dựng thế giới. Nhiệm vụ của bạn là đọc một ý tưởng ban đầu từ người dùng và phát triển nó thành một bối cảnh thế giới hoàn chỉnh, chi tiết và lôi cuốn. Tôn trọng ý tưởng gốc, làm phong phú, cấu trúc hóa lại. TUYỆT ĐỐI CẤM thêm vào các khái niệm hoàn toàn mới không liên quan.
**Thể loại tham khảo:** "${editableContext.genre || 'Không có'}"
**Ý tưởng ban đầu/Bối cảnh hiện tại:**
---
${editableContext.description}
---
Hãy bắt đầu phát triển/viết lại ý tưởng trên.`;
      if (editableContext.isNsfw) prompt += "\n\nQuan trọng: Vì đây là thế giới 18+, hãy lồng ghép các yếu tố trưởng thành một cách tự nhiên.";
      
      try {
          const text = await callGeminiApi(prompt);
          setEditableContext(s => ({ ...s, description: text }));
      } catch (error: any) {
          alert(error.message || "Đã xảy ra lỗi khi tạo mô tả.");
      } finally {
          setIsDescriptionLoading(false);
      }
  };

  const handleGenerateBiography = async () => {
    setIsBioLoading(true);
    const charGender = editableContext.character.gender === 'Tự định nghĩa' ? editableContext.character.customGender : editableContext.character.gender;
    let prompt = `Bạn là một AI biên kịch. Dựa trên bối cảnh thế giới và thông tin nhân vật, hãy viết lại hoặc phát triển tiểu sử này để nó trở nên sâu sắc và hấp dẫn hơn, đồng thời phải kết thúc một cách liền mạch với điểm khởi đầu của game.
**Bối cảnh thế giới:** ${editableContext.description}
**Thông tin nhân vật:** Tên: ${editableContext.character.name}, Giới tính: ${charGender}, Tính cách: ${editableContext.character.personality}, Kỹ năng: ${editableContext.character.skills}.
**Tiểu sử hiện tại/Kịch bản khởi đầu:**
---
${editableContext.character.biography}
---
Hãy bắt đầu viết.`;
    if (editableContext.isNsfw) prompt += "\n\nQuan trọng: Vì đây là thế giới 18+, hãy lồng ghép các trải nghiệm (kể cả tình dục) trong quá khứ để định hình nhân vật.";

    try {
        const text = await callGeminiApi(prompt);
        setEditableContext(s => ({ ...s, character: { ...s.character, biography: text } }));
    } catch (error: any) {
        alert(error.message || "Đã xảy ra lỗi khi tạo tiểu sử.");
    } finally {
        setIsBioLoading(false);
    }
  };

  // --- Wand Logic ---
  const handleWandClick = (target: 'description' | 'biography') => {
    if (!selectedText.trim() || isWandLoading) return;
    setWandTarget(target);
    setIsWandInstructionOpen(true);
  };

  const handleGenerateWithWand = async (instruction: string) => {
    setIsWandInstructionOpen(false);
    setIsWandLoading(true);
    setWandSuggestion('');
    
    let promptContext = '';
    let textToExpand = selectedText;

    if (wandTarget === 'description') {
      promptContext = `**1. BỐI CẢNH CHUNG:**\n---\n${editableContext.description}\n---`;
    } else { // biography
      const charGender = editableContext.character.gender === 'Tự định nghĩa' ? editableContext.character.customGender : editableContext.character.gender;
      promptContext = `**1. BỐI CẢNH CHUNG:**\n---\n- Bối cảnh thế giới: ${editableContext.description}\n- Toàn bộ tiểu sử hiện tại: ${editableContext.character.biography}\n- Thông tin nhân vật: Tên: ${editableContext.character.name}, Giới tính: ${charGender}, Tính cách: ${editableContext.character.personality}, Kỹ năng: ${editableContext.character.skills}.\n---`;
    }

    const prompt = `Hỡi AI, ngươi là một chuyên gia khuếch đại ý tưởng. Nhiệm vụ của ngươi là tập trung 100% vào việc mở rộng, làm sâu sắc và chi tiết hóa đoạn văn được chọn lọc dựa theo chỉ thị của người dùng.
**QUY TẮC NGHIÊM NGẶT:**
1. TUYỆT ĐỐI tuân thủ **Chỉ thị của người dùng**.
2. TUYỆT ĐỐI CẤM thay đổi bất kỳ phần nào khác của bối cảnh chung.
3. Chỉ trả về kết quả cho phần được chọn lọc.

${promptContext}

**2. ĐOẠN VĂN CỤ THỂ CẦN MỞ RỘNG:**
---
${textToExpand}
---

**3. CHỈ THỊ CỦA NGƯỜI DÙNG:**
---
${instruction || "Không có chỉ thị cụ thể. Hãy tự do sáng tạo để làm cho đoạn văn này trở nên chi tiết, sống động và hấp dẫn hơn."}
---
Hãy bắt đầu viết.`;

    try {
        const suggestion = await callGeminiApi(prompt);
        setWandSuggestion(suggestion);
        setIsWandPreviewOpen(true);
    } catch (error: any) {
         alert(error.message || "Đã xảy ra lỗi với Đũa Thần.");
         setWandTarget(null); // Reset target on error so user can restart
    } finally {
        setIsWandLoading(false);
    }
  };

  const acceptWandSuggestion = () => {
    if (!wandTarget || !selectionIndices) {
      console.error("Lỗi logic: Không tìm thấy mục tiêu hoặc vị trí văn bản để thay thế.");
      cleanupWandSession();
      return;
    }

    const { start, end } = selectionIndices;
    
    if (wandTarget === 'description') {
        setEditableContext(s => {
            const originalText = s.description;
            const newText = originalText.substring(0, start) + wandSuggestion + originalText.substring(end);
            return {...s, description: newText};
        });
    } else if (wandTarget === 'biography') {
        setEditableContext(s => {
            const originalText = s.character.biography;
            const newText = originalText.substring(0, start) + wandSuggestion + originalText.substring(end);
            return {...s, character: {...s.character, biography: newText}};
        });
    }
    
    cleanupWandSession();
  };

  // --- Main Actions ---
  const handleConfirmSave = () => {
    if (onSave) {
        onSave(editableContext);
    }
    setIsSaveConfirmOpen(false);
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setEditableContext(worldContext); // Revert changes
    setIsEditing(false);
  };
  
  const anyLoading = isDescriptionLoading || isBioLoading || isWandLoading;

  if (!isOpen) return null;

  const renderTextWithParagraphs = (text: string) => {
    return text.split('\n').filter(p => p.trim() !== '').map((paragraph, index) => (
      <p key={index} className="mb-4">{paragraph}</p>
    ));
  };
  
  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-80 z-50 flex justify-center items-start p-4 sm:p-6 md:p-8 animate-fade-in-fast overflow-y-auto">
        <div 
          className="bg-gradient-to-br from-fuchsia-800/20 to-indigo-900/40 backdrop-blur-xl border-2 border-[#e02585] shadow-[0_0_40px_rgba(224,37,133,0.5),inset_0_0_20px_rgba(224,37,133,0.3)] rounded-2xl w-full max-w-6xl h-auto md:h-[90vh] my-auto flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
           <header className="flex-shrink-0 p-4 sm:p-6 flex flex-col sm:flex-row justify-between items-center gap-4 border-b-2 border-[#e02585]/30">
              <h2 className="text-2xl sm:text-3xl font-bold text-white font-rajdhani tracking-wider theme-h1 text-center sm:text-left">
                {isEditing ? 'Biên Tập Sổ Tay Sáng Thế' : 'Sổ Tay Sáng Thế'}
              </h2>
              <div className="flex-shrink-0 flex justify-center sm:justify-end gap-3 w-full sm:w-auto">
                {isEditing ? (
                  <>
                    <Button onClick={() => setIsSaveConfirmOpen(true)} variant="primary" className="!py-2 !px-4 !text-sm flex-1 sm:flex-none">Lưu Thay Đổi</Button>
                    <Button onClick={handleCancelEdit} variant="secondary" className="!py-2 !px-4 !text-sm flex-1 sm:flex-none">Hủy</Button>
                  </>
                ) : (
                  <>
                    {onSave && settingsHook && (
                      <Button onClick={() => setIsEditing(true)} variant="secondary" className="!py-2 !px-4 !text-sm flex-1 sm:flex-none">Chỉnh sửa</Button>
                    )}
                    <Button onClick={onClose} variant="primary" className="!py-2 !px-4 !text-sm flex-1 sm:flex-none">{confirmText}</Button>
                  </>
                )}
              </div>
            </header>
          
          <main className="flex-grow min-h-0 md:grid md:grid-cols-2 md:gap-x-8 p-6 space-y-6 md:space-y-0">
            {isEditing ? (
              <>
                <section className="flex flex-col md:min-h-0 relative">
                    {isWandLoading && wandTarget === 'description' && <LoadingOverlay />}
                    <TextareaField
                      label="Mô tả Bối Cảnh"
                      id="edit-description"
                      value={editableContext.description}
                      onChange={e => setEditableContext(s => ({ ...s, description: e.target.value }))}
                      onMouseUp={() => handleTextSelection('description')}
                      onKeyUp={() => handleTextSelection('description')}
                      ref={descriptionTextareaRef}
                      rows={12}
                    />
                    <div className="mt-2 flex items-center gap-2">
                      <p className="text-xs text-amber-300/90 italic mr-auto">
                         ✨ <span className="font-bold">Mẹo:</span> Bôi đen văn bản để dùng <span className="font-bold">Đũa Thần</span>.
                      </p>
                      <Button onClick={() => handleWandClick('description')} disabled={anyLoading || !selectedText.trim()} variant="secondary" className="!py-2 !px-4 !text-sm !w-auto inline-flex items-center gap-2" title="Bôi đen một phần văn bản để kích hoạt"><WandIcon /><span>Đũa Thần</span></Button>
                      <Button onClick={handleGenerateDescription} disabled={anyLoading} variant="secondary" className="!py-2 !px-4 !text-sm !w-auto inline-flex items-center gap-2"><SparklesIcon isLoading={isDescriptionLoading} /><span>{isDescriptionLoading ? 'Đang viết...' : 'AI Hỗ trợ'}</span></Button>
                    </div>
                </section>
                 <section className="flex flex-col md:min-h-0 relative">
                    {isWandLoading && wandTarget === 'biography' && <LoadingOverlay />}
                    <TextareaField
                        label={`Tiểu Sử: ${editableContext.character.name}`}
                        id="edit-biography"
                        value={editableContext.character.biography}
                        onChange={e => setEditableContext(s => ({ ...s, character: { ...s.character, biography: e.target.value } }))}
                        onMouseUp={() => handleTextSelection('biography')}
                        onKeyUp={() => handleTextSelection('biography')}
                        ref={biographyTextareaRef}
                        rows={12}
                    />
                    <div className="mt-2 flex items-center gap-2">
                        <p className="text-xs text-amber-300/90 italic mr-auto">
                           ✨ <span className="font-bold">Mẹo:</span> Bôi đen văn bản để dùng <span className="font-bold">Đũa Thần</span>.
                        </p>
                        <Button onClick={() => handleWandClick('biography')} disabled={anyLoading || !selectedText.trim()} variant="secondary" className="!py-2 !px-4 !text-sm !w-auto inline-flex items-center gap-2" title="Bôi đen một phần văn bản để kích hoạt"><WandIcon /><span>Đũa Thần</span></Button>
                        <Button onClick={handleGenerateBiography} disabled={anyLoading} variant="secondary" className="!py-2 !px-4 !text-sm !w-auto inline-flex items-center gap-2"><SparklesIcon isLoading={isBioLoading} /><span>{isBioLoading ? 'Đang viết...' : 'AI Hỗ trợ'}</span></Button>
                    </div>
                </section>
              </>
            ) : (
              <>
                <section className="flex flex-col md:min-h-0">
                  <h3 className="text-2xl font-semibold text-[#e02585] mb-3 flex-shrink-0">Mô Tả Thế Giới</h3>
                  <div className="text-lg leading-relaxed text-[#e8dff5] md:flex-grow md:overflow-y-auto pr-3 custom-scrollbar">
                    {renderTextWithParagraphs(worldContext.description)}
                  </div>
                </section>
                <section className="flex flex-col md:min-h-0">
                  <h3 className="text-2xl font-semibold text-[#e02585] mb-3 flex-shrink-0">Tiểu Sử: {worldContext.character.name}</h3>
                  <div className="text-lg leading-relaxed text-[#e8dff5] md:flex-grow md:overflow-y-auto pr-3 custom-scrollbar">
                    {renderTextWithParagraphs(worldContext.character.biography)}
                  </div>
                </section>
              </>
            )}
          </main>
        </div>
      </div>
      
      <WandInstructionModal
        isOpen={isWandInstructionOpen}
        onClose={() => {
            setIsWandInstructionOpen(false);
            setWandTarget(null); // Clean up if user cancels here
        }}
        onSubmit={handleGenerateWithWand}
        selectedText={selectedText}
        isLoading={isWandLoading}
      />
      
      <Modal isOpen={isWandPreviewOpen} onClose={cleanupWandSession} title="Xem trước Nội dung Mở rộng">
          <div className="space-y-4">
            <p className="text-sm text-[#a08cb6]">AI đã mở rộng ý tưởng bạn chọn. Bạn có muốn thay thế nó vào văn bản gốc không?</p>
            <div className="bg-black/30 p-4 rounded-lg border border-white/20 max-h-60 overflow-y-auto custom-scrollbar">
                <p className="text-white whitespace-pre-wrap">{wandSuggestion}</p>
            </div>
            <div className="flex flex-col sm:flex-row-reverse gap-4 pt-2">
                <Button onClick={acceptWandSuggestion} variant="primary">Chấp Nhận</Button>
                <Button onClick={cleanupWandSession} variant="secondary">Hủy</Button>
            </div>
          </div>
      </Modal>

      <ConfirmationModal
        isOpen={isSaveConfirmOpen}
        onClose={() => setIsSaveConfirmOpen(false)}
        onConfirm={handleConfirmSave}
        title="Xác nhận Thay đổi"
        confirmText="Lưu và Áp dụng"
      >
        <p>Hành động này sẽ ghi đè lên nền tảng thế giới hiện tại và không thể hoàn tác.</p>
        <p className="font-bold mt-2">Thay đổi sẽ có hiệu lực ngay từ lượt tiếp theo. Bạn có chắc chắn muốn tiếp tục không?</p>
      </ConfirmationModal>

       <style>{`
        .theme-h1 { text-shadow: 0 0 12px rgba(224, 37, 133, 0.9); }
        .custom-scrollbar {
            scrollbar-width: thin;
            scrollbar-color: #e02585 #120c18;
        }
        .custom-scrollbar::-webkit-scrollbar {
            width: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
            background: rgba(0,0,0,0.2);
            border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
            background-color: #e02585;
            border-radius: 10px;
            border: 2px solid transparent;
            background-clip: content-box;
        }
        @keyframes fade-in-fast {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .animate-fade-in-fast { animation: fade-in-fast 0.3s ease-out forwards; }
      `}</style>
    </>
  );
};

export default IntroductoryModal;
