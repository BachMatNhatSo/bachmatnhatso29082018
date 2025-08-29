
import React, { useState, useRef } from 'react';
import { WorldCreationState, NarrativePerspective } from '../../types';
import FormSection from './FormSection';
import InputField from '../ui/InputField';
import TextareaField from '../ui/TextareaField';
import ToggleSwitch from '../ui/ToggleSwitch';
import { useSettings } from '../../hooks/useSettings';
import { SparklesIcon } from '../icons/SparklesIcon';
import { GoogleGenAI } from '@google/genai';
import Button from '../ui/Button';
import { WandIcon } from '../icons/WandIcon';
import Modal from '../ui/Modal';
import WandInstructionModal from './WandInstructionModal';


interface WorldInfoFormProps {
    state: WorldCreationState;
    setState: React.Dispatch<React.SetStateAction<WorldCreationState>>;
    settingsHook: ReturnType<typeof useSettings>;
}

const perspectiveDescriptions: Record<NarrativePerspective, { title: string; text: string; special?: string }> = {
  'Nhãn Quan Toàn Tri': {
    title: 'Nhãn Quan Toàn Tri (Khuyến khích)',
    text: 'Bạn sẽ theo chân nhân vật chính (ngôi thứ ba giới hạn), nhưng đôi khi, AI sẽ hé lộ những "cảnh cắt" đặc biệt về các sự kiện, suy nghĩ và bí mật mà nhân vật của bạn không hề hay biết, tạo ra sự kịch tính và chiều sâu cho cốt truyện.',
    special: 'Các "cảnh cắt" này sẽ được hiển thị trong một khung riêng biệt với biểu tượng con mắt (👁️) để bạn dễ dàng nhận ra.',
  },
  'Ngôi thứ ba Giới hạn': {
    title: 'Ngôi thứ ba Giới hạn',
    text: 'Câu chuyện được kể qua góc nhìn của nhân vật chính. Bạn chỉ biết những gì nhân vật của bạn biết, thấy, và cảm nhận. Một trải nghiệm nhập vai cổ điển.',
  },
  'Ngôi thứ hai': {
    title: 'Ngôi thứ hai',
    text: 'AI sẽ kể chuyện trực tiếp với bạn, sử dụng đại từ "Bạn". Đây là lối kể chuyện nhập vai sâu, khiến bạn cảm thấy mình thực sự là nhân vật chính.',
  },
  'Ngôi thứ ba Toàn tri': {
    title: 'Ngôi thứ ba Toàn tri (Cũ)',
    text: 'Người kể chuyện biết mọi thứ. AI có thể mô tả suy nghĩ và hành động của bất kỳ nhân vật nào, ở bất kỳ đâu, và lồng ghép chúng trực tiếp vào dòng tự sự chính.',
  },
};


const WorldInfoForm: React.FC<WorldInfoFormProps> = ({ state, setState, settingsHook }) => {
    const [isDescriptionLoading, setIsDescriptionLoading] = useState(false);
    const [isWandLoading, setIsWandLoading] = useState(false);
    const { geminiService } = settingsHook;
    const [selectedText, setSelectedText] = useState('');
    const [isWandPreviewModalOpen, setIsWandPreviewModalOpen] = useState(false);
    const [isWandInstructionModalOpen, setIsWandInstructionModalOpen] = useState(false);
    const [wandSuggestion, setWandSuggestion] = useState('');
    const descriptionTextareaRef = useRef<HTMLTextAreaElement>(null);

    const handleTextSelection = () => {
        if (descriptionTextareaRef.current) {
            const text = descriptionTextareaRef.current.value.substring(
                descriptionTextareaRef.current.selectionStart,
                descriptionTextareaRef.current.selectionEnd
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

    const handleGenerateDescription = async () => {
        if (!state.genre && !state.description.trim()) {
            alert("Vui lòng nhập Thể loại Vị Diện hoặc Mô tả Bối Cảnh trước khi tạo.");
            return;
        }

        setIsDescriptionLoading(true);

        let basePrompt: string;

        if (state.description.trim()) {
            basePrompt = `Bạn là một AI biên kịch và xây dựng thế giới. Nhiệm vụ của bạn là đọc một ý tưởng ban đầu từ người dùng và phát triển nó thành một bối cảnh thế giới hoàn chỉnh, chi tiết và lôi cuốn.

**Yêu cầu:**
1.  **Tôn trọng ý tưởng gốc:** Giữ lại và làm sâu sắc thêm tất cả các yếu tố cốt lõi mà người dùng đã cung cấp (tên địa danh, nhân vật, sự kiện, khái niệm...).
2.  **Làm phong phú:** Mở rộng các chi tiết, lấp đầy những khoảng trống một cách logic và sáng tạo để tạo ra một bức tranh toàn cảnh sống động.
3.  **Cấu trúc hóa:** Sắp xếp lại thông tin thành một đoạn văn xuôi mạch lạc, có cấu trúc rõ ràng (ví dụ: giới thiệu chung, địa lý, chính trị, văn hóa, các yếu tố đặc trưng...), nhưng CHỈ dựa trên những gì người dùng đã cung cấp hoặc suy luận logic từ đó.
4.  **TUYỆT ĐỐI CẤM:** Không được tự ý thêm vào các khái niệm, yếu tố, hoặc chi tiết hoàn toàn mới mà không có trong hoặc không liên quan trực tiếp đến ý tưởng gốc của người dùng. Mục tiêu là phát triển, không phải thay thế.

**Thể loại tham khảo (nếu có):** "${state.genre || 'Không có'}"
**Ý tưởng ban đầu của người dùng:**
---
${state.description}
---

Hãy bắt đầu phát triển ý tưởng trên thành một bối cảnh thế giới hoàn chỉnh.`;

        } else {
            basePrompt = `Dựa trên thể loại "${state.genre}", hãy xây dựng một thế giới chi tiết. Cần bao gồm:

- Tên thế giới: Một cái tên có ý nghĩa, gợi lên đặc trưng của thế giới.
- Tổng quan: Mô tả khái quát về thế giới (ví dụ: đang ở trong thời kỳ chiến tranh, thịnh vượng, hay suy tàn).
- Cấu trúc xã hội và chính trị: Các thế lực chính, hệ thống cai trị, và mối quan hệ giữa các phe phái.
- Đặc trưng địa lý và văn hóa: Những vùng đất đặc biệt, các chủng tộc sinh sống, và phong tục tập quán nổi bật.
- Yếu tố đặc biệt: Một yếu tố độc đáo của thế giới (ví dụ: một loại ma thuật hiếm, một bí mật cổ xưa).

Hãy viết một đoạn văn mạch lạc, kết hợp các yếu-tố trên để tạo nên một bối cảnh hấp dẫn và có tính sáng tạo.`;
        }

        let prompt = basePrompt;
        if (state.isNsfw) {
            prompt += "\n\nQuan trọng: Vì đây là thế giới 18+, hãy lồng ghép các yếu tố trưởng thành, nhục dục, hoặc bạo lực một cách tự nhiên vào các khía cạnh trên (ví dụ: một xã hội tôn thờ khoái lạc, một phe phái chính trị tàn bạo, các phong tục văn hóa nhạy cảm).";
        }
        
        try {
            const text = await callGeminiApi(prompt);
            setState(s => ({ ...s, description: text }));
        } catch (error: any) {
            console.error("Error generating world description:", error);
            alert(error.message || "Đã xảy ra lỗi khi tạo mô tả. Vui lòng thử lại.");
        } finally {
            setIsDescriptionLoading(false);
        }
    }
    
    const handleWandClick = () => {
        if (!selectedText.trim() || isDescriptionLoading || isWandLoading) return;
        setIsWandInstructionModalOpen(true);
    }
    
    const handleGenerateWithWand = async (instruction: string) => {
        setIsWandInstructionModalOpen(false);
        setIsWandLoading(true);
        setWandSuggestion('');
        
        const prompt = `Hỡi AI, vai trò của ngươi là một chuyên gia khuếch đại ý tưởng. Ta sẽ cung cấp cho ngươi ba thứ: (1) Toàn bộ bối cảnh chung để ngươi hiểu logic, (2) một đoạn văn cụ thể đã được chọn lọc, và (3) một chỉ thị cụ thể từ người dùng.

Nhiệm vụ của ngươi là tập trung 100% vào việc mở rộng, làm sâu sắc và chi tiết hóa đoạn văn được chọn lọc **dựa theo chỉ thị của người dùng**.

**QUY TẮC NGHIÊM NGẶT:**
1. TUYỆT ĐỐI tuân thủ **Chỉ thị của người dùng**. Đây là yêu cầu quan trọng nhất.
2. TUYỆT ĐỐI CẤM thay đổi hay viết lại bất kỳ phần nào khác của bối cảnh chung không được chọn lọc.
3. Chỉ trả về kết quả cho phần được chọn lọc.

**1. BỐI CẢNH CHUNG (Để tham khảo logic):**
---
${state.description}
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
        setState(s => ({...s, description: s.description.replace(selectedText, wandSuggestion)}));
        setIsWandPreviewModalOpen(false);
        setSelectedText('');
        setWandSuggestion('');
    }

    const currentDescription = perspectiveDescriptions[state.narrativePerspective];
    const anyLoading = isDescriptionLoading || isWandLoading;

    return (
        <FormSection title="Thông Tin Vị Diện" description="Đặt nền móng cho thế giới mà bạn sắp thống trị.">
            <InputField
                label="Thể loại Vị Diện"
                id="genre"
                placeholder="VD: Tiên hiệp, Tận thế, Hoan dâm thế giới..."
                value={state.genre}
                onChange={e => setState(s => ({ ...s, genre: e.target.value }))}
            />
            <div>
                <label htmlFor="narrative-perspective" className="block text-sm font-medium text-[#e8dff5] mb-2">Ngôi kể</label>
                <select
                    id="narrative-perspective"
                    value={state.narrativePerspective}
                    onChange={e => setState(s => ({ ...s, narrativePerspective: e.target.value as NarrativePerspective }))}
                    className="w-full px-4 py-3 bg-[#120c18] border-2 border-[#3a2d47] rounded-lg text-white placeholder:text-[#a08cb6]/50 focus:outline-none focus:ring-2 focus:ring-[#e02585] focus:border-[#e02585] transition-all"
                >
                    <option value="Nhãn Quan Toàn Tri">Nhãn Quan Toàn Tri (Mặc định)</option>
                    <option value="Ngôi thứ ba Giới hạn">Ngôi thứ ba Giới hạn</option>
                    <option value="Ngôi thứ hai">Ngôi thứ hai</option>
                    <option value="Ngôi thứ ba Toàn tri">Ngôi thứ ba Toàn tri (Cũ)</option>
                </select>
                {currentDescription && (
                    <div className="mt-3 p-3 bg-black/20 rounded-lg border border-[#e02585]/30 transition-all duration-300 animate-fade-in-fast">
                        <p className="text-sm font-semibold text-[#e02585]">{currentDescription.title}</p>
                        <p className="text-xs text-gray-300 mt-1">{currentDescription.text}</p>
                        {currentDescription.special && (
                            <p className="text-xs text-amber-300 mt-2 font-bold">[ĐIỂM ĐẶC BIỆT] {currentDescription.special}</p>
                        )}
                    </div>
                )}
            </div>
            <div>
                <TextareaField
                    label="Mô tả Bối Cảnh"
                    id="description"
                    placeholder="Mô tả chi tiết về bối cảnh, lịch sử, các thế lực chính... hoặc để AI hỗ trợ."
                    value={state.description}
                    onChange={e => setState(s => ({ ...s, description: e.target.value }))}
                    onMouseUp={handleTextSelection}
                    ref={descriptionTextareaRef}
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
                        onClick={handleGenerateDescription}
                        disabled={anyLoading}
                        variant="secondary"
                        className="!py-2 !px-4 !text-sm !w-auto inline-flex items-center gap-2"
                    >
                        <SparklesIcon isLoading={isDescriptionLoading} />
                        <span>{isDescriptionLoading ? 'Đang sáng tạo...' : 'AI Hỗ trợ Bối cảnh'}</span>
                    </Button>
                </div>
            </div>
            <ToggleSwitch
                label="Chế độ 18+ (NSFW)"
                id="nsfw-toggle"
                enabled={state.isNsfw}
                setEnabled={enabled => setState(s => ({ ...s, isNsfw: enabled }))}
                description="Cốt truyện sẽ chứa các tình huống và mô tả tình dục không che đậy."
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

export default WorldInfoForm;
