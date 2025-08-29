
import React, { useState, useRef } from 'react';
import { WorldCreationState } from '../../types';
import FormSection from './FormSection';
import InputField from '../ui/InputField';
import TextareaField from '../ui/TextareaField';
import { useSettings } from '../../hooks/useSettings';
import { SparklesIcon } from '../icons/SparklesIcon';
import { GoogleGenAI } from '@google/genai';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import { WandIcon } from '../icons/WandIcon';
import WandInstructionModal from './WandInstructionModal';

interface CharacterInfoFormProps {
    state: WorldCreationState;
    setState: React.Dispatch<React.SetStateAction<WorldCreationState>>;
    settingsHook: ReturnType<typeof useSettings>;
}

const CharacterInfoForm: React.FC<CharacterInfoFormProps> = ({ state, setState, settingsHook }) => {
    const [isBioLoading, setIsBioLoading] = useState(false);
    const [isWandLoading, setIsWandLoading] = useState(false);
    const { geminiService } = settingsHook;
    const [selectedText, setSelectedText] = useState('');
    const [isWandPreviewModalOpen, setIsWandPreviewModalOpen] = useState(false);
    const [isWandInstructionModalOpen, setIsWandInstructionModalOpen] = useState(false);
    const [wandSuggestion, setWandSuggestion] = useState('');
    const biographyTextareaRef = useRef<HTMLTextAreaElement>(null);

    const handleCharacterChange = (field: string, value: any) => {
        setState(s => ({ ...s, character: { ...s.character, [field]: value } }));
    };

    const handleTextSelection = () => {
        if (biographyTextareaRef.current) {
            const text = biographyTextareaRef.current.value.substring(
                biographyTextareaRef.current.selectionStart,
                biographyTextareaRef.current.selectionEnd
            );
            setSelectedText(text);
        }
    };

    const callGeminiApi = async (prompt: string): Promise<string> => {
        if (!geminiService) {
            throw new Error("Dịch vụ AI chưa sẵn sàng.");
        }
        
        const response = await geminiService.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });
        return response.text;
    }

    const handleGenerateBiography = async () => {
         if (!state.description) {
            alert("Vui lòng tạo mô tả bối cảnh thế giới trước khi tạo tiểu sử.");
            return;
        }
        setIsBioLoading(true);

        const charGender = state.character.gender === 'Tự định nghĩa' ? state.character.customGender : state.character.gender;
        const userProvidedBiography = state.character.biography.trim();
        let basePrompt: string;

        if (userProvidedBiography) {
            basePrompt = `Bạn là một AI biên kịch bậc thầy. Nhiệm vụ của bạn là kết hợp hài hòa giữa việc sáng tạo tiểu sử và việc tôn trọng bối cảnh khởi đầu của người dùng.

**YÊU CẦU NGHIÊM NGẶT:**
1.  **"Kịch bản khởi đầu" là bất biến:** Xem đoạn văn do người dùng cung cấp là khoảnh khắc HIỆN TẠI và là điểm bắt đầu của game.
2.  **Sáng tạo có định hướng:** Dựa vào thông tin nhân vật và thế giới, hãy tự do viết một tiểu sử chi tiết về quá khứ, nguồn gốc, động lực của nhân vật để giải thích tại sao họ lại có mặt tại "Kịch bản khởi đầu" này.
3.  **Kết thúc tại Hiện tại:** Đoạn tiểu sử bạn viết BẮT BUỘC phải kết thúc bằng việc mô tả lại "Kịch bản khởi đầu" của người dùng một cách liền mạch.
4.  **TUYỆT ĐỐI CẤM:** Không được viết bất kỳ sự kiện nào xảy ra SAU "Kịch bản khởi đầu". Dòng thời gian phải dừng lại ngay tại điểm người dùng đã chọn.

**Dữ liệu tham khảo (để đảm bảo nhất quán):**
- Bối cảnh thế giới: ${state.description || 'Chưa có.'}
- Thông tin nhân vật: Tên: ${state.character.name || 'Chưa có'}, Giới tính: ${charGender}, Tính cách: ${state.character.personality || 'Chưa có'}, Kỹ năng: ${state.character.skills || 'Chưa có'}.

**Kịch bản khởi đầu từ người dùng (điểm kết của tiểu sử):**
---
${userProvidedBiography}
---

Hãy bắt đầu viết tiểu sử dẫn đến kịch bản trên.`;
        } else {
            basePrompt = `Dựa trên các đặc điểm của nhân vật và bối cảnh thế giới đã được tạo ra, hãy viết một tiểu sử chi tiết và có chiều sâu. Tiểu sử này cần thể hiện:
- Quá khứ: Nhân vật sinh ra và lớn lên ở đâu trong thế giới này? Cuộc sống thời thơ ấu của họ bị ảnh hưởng bởi bối cảnh thế giới như thế nào?
- Động lực: Điều gì đã thúc đẩy nhân vật phát triển kỹ năng hay tính cách hiện tại? Mục tiêu hay khát vọng lớn nhất của họ là gì?
- Mối quan hệ: Nhân vật có mối liên hệ nào với các thế lực hoặc sự kiện quan trọng trong thế giới?

Hãy lồng ghép một cách tự nhiên các yếu tố của thế giới vào câu chuyện của nhân vật, ví dụ: nhân vật phải luyện tập ma thuật vì một cuộc chiến tranh đang đến, hoặc lớn lên trong một xã hội phân biệt chủng tộc. Tiểu sử này sẽ là tiền đề để bắt đầu game.

**BỐI CẢNH THẾ GIỚI:**
${state.description || 'Thế giới chưa được mô tả chi tiết.'}

**THÔNG TIN NHÂN VẬT:**
- Tên: ${state.character.name || 'Chưa có tên'}
- Giới tính: ${charGender}
- Tính cách: ${state.character.personality || 'Chưa xác định'}
- Kỹ năng: ${state.character.skills || 'Chưa xác định'}`;
        }
        
        let prompt = basePrompt;
        if (state.isNsfw) {
            prompt += "\n\nQuan trọng: Vì đây là thế giới 18+, hãy lồng ghép các trải nghiệm (kể cả tình dục) trong quá khứ như những sự kiện quan trọng định hình nên con người, động lực và mối quan hệ của nhân vật.";
        }
        
        try {
            const text = await callGeminiApi(prompt);
            handleCharacterChange('biography', text);
        } catch (error: any) {
            console.error("Error generating character biography:", error);
            alert(error.message || "Đã xảy ra lỗi khi tạo tiểu sử. Vui lòng thử lại.");
        } finally {
            setIsBioLoading(false);
        }
    }

    const handleWandClick = () => {
        if (!selectedText.trim() || isBioLoading || isWandLoading) return;
        setIsWandInstructionModalOpen(true);
    }
    
    const handleGenerateWithWand = async (instruction: string) => {
        setIsWandInstructionModalOpen(false);
        setIsWandLoading(true);
        setWandSuggestion('');
        
        const charGender = state.character.gender === 'Tự định nghĩa' ? state.character.customGender : state.character.gender;
        
        const prompt = `Hỡi AI, vai trò của ngươi là một chuyên gia khuếch đại ý tưởng. Ta sẽ cung cấp cho ngươi ba thứ: (1) Toàn bộ bối cảnh chung để ngươi hiểu logic, (2) một đoạn văn cụ thể đã được chọn lọc, và (3) một chỉ thị cụ thể từ người dùng.

Nhiệm vụ của ngươi là tập trung 100% vào việc mở rộng, làm sâu sắc và chi tiết hóa đoạn văn được chọn lọc **dựa theo chỉ thị của người dùng**.

**QUY TẮC NGHIÊM NGẶT:**
1. TUYỆT ĐỐI tuân thủ **Chỉ thị của người dùng**. Đây là yêu cầu quan trọng nhất.
2. TUYỆT ĐỐI CẤM thay đổi hay viết lại bất kỳ phần nào khác của bối cảnh chung không được chọn lọc.
3. Chỉ trả về kết quả cho phần được chọn lọc.

**1. BỐI CẢNH CHUNG (Để tham khảo logic):**
---
- Bối cảnh thế giới: ${state.description}
- Toàn bộ tiểu sử hiện tại: ${state.character.biography}
- Thông tin nhân vật: Tên: ${state.character.name || 'Chưa có'}, Giới tính: ${charGender}, Tính cách: ${state.character.personality || 'Chưa có'}, Kỹ năng: ${state.character.skills || 'Chưa có'}.
---

**2. ĐOẠN VĂN CỤ THỂ CẦN MỞ RỘNG:**
---
${selectedText}
---

**3. CHỈ THỊ CỦA NGƯỜI DÙNG:**
---
${instruction || "Không có chỉ thị cụ thể. Hãy tự do sáng tạo để làm cho đoạn văn này trở nên chi tiết, sống động và hấp dẫn hơn."}
---

Hãy bắt đầu viết.`;

        try {
            const suggestion = await callGeminiApi(prompt);
            setWandSuggestion(suggestion);
            setIsWandPreviewModalOpen(true);
        } catch (error: any) {
             console.error("Error with magic wand:", error);
             alert(error.message || "Đã xảy ra lỗi với Đũa Thần. Vui lòng thử lại.");
        } finally {
            setIsWandLoading(false);
        }
    }
    
    const acceptWandSuggestion = () => {
        const newBio = state.character.biography.replace(selectedText, wandSuggestion);
        handleCharacterChange('biography', newBio);
        setIsWandPreviewModalOpen(false);
        setSelectedText('');
        setWandSuggestion('');
    }
    
    const anyLoading = isBioLoading || isWandLoading;

    return (
        <FormSection title="Thông Tin Nhân Vật" description="Kiến tạo linh hồn sẽ khuấy đảo vị diện này.">
            <InputField
                label="Tên Nhân Vật"
                id="char-name"
                placeholder="Tên gọi của bạn"
                value={state.character.name}
                onChange={e => handleCharacterChange('name', e.target.value)}
            />
            
            <div>
                <label className="block text-sm font-medium text-[#e8dff5] mb-2">Giới tính</label>
                <div className="flex flex-wrap gap-x-6 gap-y-3">
                    {['Nam', 'Nữ', 'Tự định nghĩa'].map(g => (
                        <label key={g} className="flex items-center cursor-pointer">
                            <input
                                type="radio"
                                name="gender"
                                value={g}
                                checked={state.character.gender === g}
                                onChange={() => handleCharacterChange('gender', g)}
                                className="h-4 w-4 text-[#e02585] bg-[#120c18] border-[#3a2d47] focus:ring-[#e02585] focus:ring-offset-[#1d1526]"
                            />
                            <span className="ml-2 text-sm text-[#e8dff5]">{g}</span>
                        </label>
                    ))}
                </div>
                 {state.character.gender === 'Tự định nghĩa' && (
                    <div className="mt-3">
                        <InputField
                            id="custom-gender"
                            placeholder="Nhập giới tính của bạn"
                            value={state.character.customGender}
                            onChange={e => handleCharacterChange('customGender', e.target.value)}
                        />
                    </div>
                )}
            </div>

            <InputField
                label="Tính cách"
                id="char-personality"
                placeholder="Lạnh lùng, tà ác, dâm đãng, chính nghĩa..."
                value={state.character.personality}
                onChange={e => handleCharacterChange('personality', e.target.value)}
            />

            <div>
                <TextareaField
                    label="Tiểu sử"
                    id="char-bio"
                    placeholder="Nguồn gốc, quá khứ, mục tiêu của nhân vật... hoặc để AI hỗ trợ."
                    value={state.character.biography}
                    onChange={e => handleCharacterChange('biography', e.target.value)}
                    onMouseUp={handleTextSelection}
                    ref={biographyTextareaRef}
                    rows={5}
                />
                 <div className="mt-2 flex items-center gap-2">
                    <p className="text-xs text-amber-300/90 italic mr-auto">
                       ✨ <span className="font-bold">Mẹo:</span> Bôi đen văn bản để dùng <span className="font-bold">Đũa Thần</span>.
                    </p>
                     <Button
                        onClick={handleWandClick}
                        disabled={anyLoading || !selectedText.trim()}
                        variant="secondary"
                        className="!py-2 !px-4 !text-sm !w-auto inline-flex items-center gap-2"
                        title="Bôi đen một phần văn bản để kích hoạt"
                    >
                        <WandIcon />
                        <span>{isWandLoading ? 'Đang suy tư...' : 'Đũa Thần Sáng Tạo'}</span>
                    </Button>
                    <Button
                        onClick={handleGenerateBiography}
                        disabled={anyLoading}
                        variant="secondary"
                        className="!py-2 !px-4 !text-sm !w-auto inline-flex items-center gap-2"
                    >
                        <SparklesIcon isLoading={isBioLoading} />
                        <span>{isBioLoading ? 'Đang sáng tạo...' : 'AI Hỗ trợ Tiểu sử'}</span>
                    </Button>
                </div>
            </div>

            <InputField
                label="Kỹ năng / Quyền năng khởi đầu"
                id="char-skills"
                placeholder="Tách biệt bởi dấu phẩy. VD: Đọc tâm trí, Vô ảnh cước,..."
                value={state.character.skills}
                onChange={e => handleCharacterChange('skills', e.target.value)}
            />
            <WandInstructionModal
                isOpen={isWandInstructionModalOpen}
                onClose={() => setIsWandInstructionModalOpen(false)}
                onSubmit={handleGenerateWithWand}
                selectedText={selectedText}
                isLoading={isWandLoading}
            />
             <Modal isOpen={isWandPreviewModalOpen} onClose={() => setIsWandPreviewModalOpen(false)} title="Xem trước Nội dung Mở rộng">
                 <div className="space-y-4">
                    <p className="text-sm text-[#a08cb6]">AI đã mở rộng ý tưởng bạn chọn. Bạn có muốn thay thế nó vào văn bản gốc không?</p>
                    <div className="bg-black/30 p-4 rounded-lg border border-white/20 max-h-60 overflow-y-auto custom-scrollbar">
                        <p className="text-white whitespace-pre-wrap">{wandSuggestion}</p>
                    </div>
                    <div className="flex flex-col sm:flex-row-reverse gap-4 pt-2">
                        <Button onClick={acceptWandSuggestion} variant="primary">Chấp Nhận</Button>
                        <Button onClick={() => setIsWandPreviewModalOpen(false)} variant="secondary">Hủy</Button>
                    </div>
                 </div>
            </Modal>
        </FormSection>
    )
}

export default CharacterInfoForm;
