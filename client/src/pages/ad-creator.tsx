import { useState, useRef } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Loader2, 
  Palette, 
  Upload, 
  Type, 
  Image as ImageIcon, 
  Download, 
  Copy, 
  Move3D, 
  RotateCw,
  Wand2,
  Plus,
  Trash2,
  Save
} from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface AdElement {
  id: string;
  type: "text" | "image";
  content: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize?: number;
  fontColor?: string;
  fontFamily?: string;
  fontWeight?: string;
  textAlign?: string;
  rotation?: number;
}

interface AdTemplate {
  id: number;
  name: string;
  category: string;
  platform: string;
  format: string;
  backgroundImage?: string;
  backgroundColor: string;
  elements: AdElement[];
}

export default function AdCreator() {
  const [selectedTemplate, setSelectedTemplate] = useState<AdTemplate | null>(null);
  const [elements, setElements] = useState<AdElement[]>([]);
  const [selectedElement, setSelectedElement] = useState<string | null>(null);
  const [backgroundColor, setBackgroundColor] = useState("#ffffff");
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null);
  const [aiCommand, setAiCommand] = useState("");
  const [projectTitle, setProjectTitle] = useState("");
  const canvasRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  // 기본 템플릿들
  const defaultTemplates: AdTemplate[] = [
    {
      id: 1,
      name: "학원 홍보용 - 인스타그램",
      category: "학원",
      platform: "instagram",
      format: "1:1",
      backgroundColor: "#4f46e5",
      elements: [
        {
          id: "title",
          type: "text",
          content: "○○○ 학원",
          x: 50,
          y: 50,
          width: 300,
          height: 60,
          fontSize: 32,
          fontColor: "#ffffff",
          fontFamily: "Arial",
          fontWeight: "bold",
          textAlign: "center"
        },
        {
          id: "subtitle",
          type: "text",
          content: "전문 강사진과 함께하는\n체계적인 교육",
          x: 50,
          y: 150,
          width: 300,
          height: 80,
          fontSize: 18,
          fontColor: "#ffffff",
          fontFamily: "Arial",
          fontWeight: "normal",
          textAlign: "center"
        },
        {
          id: "cta",
          type: "text",
          content: "지금 상담받기",
          x: 125,
          y: 300,
          width: 150,
          height: 40,
          fontSize: 16,
          fontColor: "#4f46e5",
          fontFamily: "Arial",
          fontWeight: "bold",
          textAlign: "center"
        }
      ]
    },
    {
      id: 2,
      name: "학원 홍보용 - 스토리",
      category: "학원",
      platform: "instagram",
      format: "9:16",
      backgroundColor: "#10b981",
      elements: [
        {
          id: "title",
          type: "text",
          content: "새학기 모집",
          x: 50,
          y: 100,
          width: 300,
          height: 60,
          fontSize: 36,
          fontColor: "#ffffff",
          fontFamily: "Arial",
          fontWeight: "bold",
          textAlign: "center"
        },
        {
          id: "subtitle",
          type: "text",
          content: "성적 향상의 비결\n전문 교육 시스템",
          x: 50,
          y: 200,
          width: 300,
          height: 100,
          fontSize: 20,
          fontColor: "#ffffff",
          fontFamily: "Arial",
          fontWeight: "normal",
          textAlign: "center"
        }
      ]
    },
    {
      id: 3,
      name: "전단지 템플릿 - A4",
      category: "학원",
      platform: "flyer",
      format: "a4",
      backgroundColor: "#f8fafc",
      elements: [
        {
          id: "header",
          type: "text",
          content: "○○○ 학원",
          x: 50,
          y: 30,
          width: 500,
          height: 80,
          fontSize: 48,
          fontColor: "#1e293b",
          fontFamily: "Arial",
          fontWeight: "bold",
          textAlign: "center"
        },
        {
          id: "content",
          type: "text",
          content: "• 체계적인 커리큘럼\n• 개인별 맞춤 지도\n• 소수 정예 수업\n• 무료 상담 진행",
          x: 50,
          y: 150,
          width: 500,
          height: 200,
          fontSize: 18,
          fontColor: "#475569",
          fontFamily: "Arial",
          fontWeight: "normal",
          textAlign: "left"
        }
      ]
    },
    {
      id: 4,
      name: "학원 강의 홍보 - 세미나형",
      category: "학원",
      platform: "instagram",
      format: "1:1",
      backgroundColor: "#ffffff",
      elements: [
        {
          id: "top-background",
          type: "text",
          content: "",
          x: 0,
          y: 0,
          width: 400,
          height: 120,
          fontSize: 16,
          fontColor: "#000000",
          fontFamily: "Arial",
          fontWeight: "normal",
          textAlign: "center"
        },
        {
          id: "top-copy",
          type: "text",
          content: "불법 에어비앤비 80% 삭제\n합법 숙소는 지금이 기회입니다",
          x: 20,
          y: 20,
          width: 360,
          height: 100,
          fontSize: 20,
          fontColor: "#ffffff",
          fontFamily: "Arial",
          fontWeight: "bold",
          textAlign: "center"
        },
        {
          id: "main-image",
          type: "image",
          content: "", // 빈 이미지로 시작
          x: 20,
          y: 130,
          width: 360,
          height: 200,
          fontSize: 16,
          fontColor: "#000000",
          fontFamily: "Arial",
          fontWeight: "normal",
          textAlign: "center"
        },
        {
          id: "cta-background",
          type: "text",
          content: "",
          x: 0,
          y: 340,
          width: 400,
          height: 60,
          fontSize: 16,
          fontColor: "#ff6600",
          fontFamily: "Arial",
          fontWeight: "normal",
          textAlign: "center"
        },
        {
          id: "cta-button",
          type: "text",
          content: "[○월 강의] 에어비앤비 무료 강의 ⟩",
          x: 20,
          y: 350,
          width: 360,
          height: 40,
          fontSize: 16,
          fontColor: "#ffffff",
          fontFamily: "Arial",
          fontWeight: "bold",
          textAlign: "center"
        }
      ]
    }
  ];

  const handleTemplateSelect = (template: AdTemplate) => {
    setSelectedTemplate(template);
    setElements([...template.elements]);
    setBackgroundColor(template.backgroundColor);
    setBackgroundImage(template.backgroundImage || null);
    setProjectTitle(template.name);
  };

  const handleElementClick = (elementId: string) => {
    setSelectedElement(elementId === selectedElement ? null : elementId);
  };

  const updateElement = (elementId: string, updates: Partial<AdElement>) => {
    setElements(prev => prev.map(el => 
      el.id === elementId ? { ...el, ...updates } : el
    ));
  };

  const addTextElement = () => {
    const newElement: AdElement = {
      id: `text_${Date.now()}`,
      type: "text",
      content: "새 텍스트",
      x: 100,
      y: 100,
      width: 200,
      height: 40,
      fontSize: 16,
      fontColor: "#000000",
      fontFamily: "Arial",
      fontWeight: "normal",
      textAlign: "left"
    };
    setElements(prev => [...prev, newElement]);
  };

  const addImageElement = () => {
    const newElement: AdElement = {
      id: `image_${Date.now()}`,
      type: "image",
      content: "", // 빈 이미지로 시작
      x: 100,
      y: 100,
      width: 200,
      height: 150,
      fontSize: 16,
      fontColor: "#000000",
      fontFamily: "Arial",
      fontWeight: "normal",
      textAlign: "center"
    };
    setElements(prev => [...prev, newElement]);
  };

  const deleteElement = (elementId: string) => {
    setElements(prev => prev.filter(el => el.id !== elementId));
    if (selectedElement === elementId) {
      setSelectedElement(null);
    }
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setBackgroundImage(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // AI 명령어 처리
  const processAiCommandMutation = useMutation({
    mutationFn: async (command: string) => {
      return apiRequest("/api/ads/ai-command", "POST", {
        command,
        elements,
        backgroundColor,
        backgroundImage
      });
    },
    onSuccess: (data) => {
      if (data.elements) setElements(data.elements);
      if (data.backgroundColor) setBackgroundColor(data.backgroundColor);
      if (data.backgroundImage) setBackgroundImage(data.backgroundImage);
      toast({
        title: "AI 명령어 실행 완료",
        description: "광고 소재가 업데이트되었습니다.",
      });
      setAiCommand("");
    },
    onError: (error) => {
      toast({
        title: "AI 명령어 실행 실패",
        description: error instanceof Error ? error.message : "명령어 실행에 실패했습니다",
        variant: "destructive",
      });
    },
  });

  // 프로젝트 저장
  const saveProjectMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("/api/ads/save", "POST", {
        title: projectTitle,
        elements,
        backgroundColor,
        backgroundImage,
        templateId: selectedTemplate?.id
      });
    },
    onSuccess: () => {
      toast({
        title: "프로젝트 저장 완료",
        description: "광고 소재가 저장되었습니다.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/ads"] });
    },
    onError: (error) => {
      toast({
        title: "저장 실패",
        description: error instanceof Error ? error.message : "저장에 실패했습니다",
        variant: "destructive",
      });
    },
  });

  const selectedElementData = elements.find(el => el.id === selectedElement);

  const getCanvasSize = () => {
    if (!selectedTemplate) return { width: 400, height: 400 };
    
    switch (selectedTemplate.format) {
      case "1:1": return { width: 400, height: 400 };
      case "9:16": return { width: 300, height: 533 };
      case "16:9": return { width: 533, height: 300 };
      case "a4": return { width: 400, height: 566 };
      default: return { width: 400, height: 400 };
    }
  };

  const canvasSize = getCanvasSize();

  return (
    <div className="flex-1 bg-gray-50 dark:bg-gray-900 overflow-hidden">
      <div className="h-full flex">
        {/* 좌측 사이드바 - 템플릿 선택 */}
        <div className="w-80 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col">
          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center">
              <Palette className="h-5 w-5 mr-2" />
              템플릿 선택
            </h2>
          </div>
          
          <ScrollArea className="flex-1 p-4">
            <div className="space-y-3">
              {defaultTemplates.map((template) => (
                <Card 
                  key={template.id} 
                  className={`cursor-pointer transition-all hover:shadow-md ${
                    selectedTemplate?.id === template.id ? 'ring-2 ring-blue-500' : ''
                  }`}
                  onClick={() => handleTemplateSelect(template)}
                >
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-medium text-sm text-gray-900 dark:text-white">
                        {template.name}
                      </h3>
                      <Badge variant="secondary" className="text-xs">
                        {template.format}
                      </Badge>
                    </div>
                    <div className="flex gap-1 mb-2">
                      <Badge variant="outline" className="text-xs">
                        {template.platform}
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        {template.category}
                      </Badge>
                    </div>
                    <div 
                      className="w-full h-16 rounded border border-gray-200 dark:border-gray-600 relative overflow-hidden"
                      style={{ 
                        backgroundColor: template.backgroundColor,
                        backgroundImage: template.backgroundImage ? `url(${template.backgroundImage})` : undefined,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center'
                      }}
                    >
                      {template.elements.slice(0, 3).map((element) => (
                        <div
                          key={element.id}
                          className="absolute text-xs font-medium overflow-hidden"
                          style={{
                            left: `${(element.x / 400) * 100}%`,
                            top: `${(element.y / 400) * 100}%`,
                            width: `${(element.width / 400) * 100}%`,
                            height: `${(element.height / 400) * 100}%`,
                            color: element.fontColor,
                            fontSize: `${(element.fontSize || 16) / 4}px`,
                            textAlign: element.textAlign as any,
                            fontWeight: element.fontWeight,
                            fontFamily: element.fontFamily,
                            backgroundColor: element.type === 'image' ? '#e5e7eb' : 
                              element.id.includes('background') ? 
                                (element.id.includes('top') ? '#000000' : 
                                 element.id.includes('cta') ? '#ff6600' : 'transparent') : 'transparent',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          {element.type === 'image' ? '이미지 영역' : element.content}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </div>

        {/* 메인 편집 영역 */}
        <div className="flex-1 flex flex-col">
          {/* 상단 툴바 */}
          <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Input
                  placeholder="프로젝트 제목"
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  className="w-64"
                />
                <Button onClick={addTextElement} size="sm">
                  <Type className="h-4 w-4 mr-1" />
                  텍스트 추가
                </Button>
                <Button onClick={addImageElement} size="sm">
                  <ImageIcon className="h-4 w-4 mr-1" />
                  이미지 추가
                </Button>
                <Button onClick={() => fileInputRef.current?.click()} size="sm">
                  <Upload className="h-4 w-4 mr-1" />
                  배경 이미지
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </div>
              <div className="flex items-center gap-2">
                <Button 
                  onClick={() => saveProjectMutation.mutate()} 
                  disabled={!projectTitle || saveProjectMutation.isPending}
                >
                  {saveProjectMutation.isPending ? (
                    <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4 mr-1" />
                  )}
                  저장
                </Button>
              </div>
            </div>
            
            {/* AI 명령어 입력 */}
            <div className="mt-4 flex gap-2">
              <Input
                placeholder="AI 명령어: '제목을 빨간색으로 변경', '배경을 파란색으로', '폰트 크기를 크게' 등"
                value={aiCommand}
                onChange={(e) => setAiCommand(e.target.value)}
                className="flex-1"
                onKeyPress={(e) => e.key === 'Enter' && aiCommand.trim() && processAiCommandMutation.mutate(aiCommand)}
              />
              <Button 
                onClick={() => processAiCommandMutation.mutate(aiCommand)}
                disabled={!aiCommand.trim() || processAiCommandMutation.isPending}
              >
                {processAiCommandMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Wand2 className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          <div className="flex-1 flex">
            {/* 캔버스 */}
            <div className="flex-1 p-8 flex items-center justify-center">
              <div className="relative">
                <div 
                  ref={canvasRef}
                  className="relative border border-gray-300 dark:border-gray-600 shadow-lg bg-white overflow-hidden"
                  style={{
                    width: canvasSize.width,
                    height: canvasSize.height,
                    backgroundColor,
                    backgroundImage: backgroundImage ? `url(${backgroundImage})` : undefined,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center'
                  }}
                >
                  {elements.map((element) => (
                    <div
                      key={element.id}
                      className={`absolute cursor-pointer border-2 transition-all ${
                        selectedElement === element.id 
                          ? 'border-blue-500 bg-blue-50 bg-opacity-20' 
                          : 'border-transparent hover:border-gray-300'
                      }`}
                      style={{
                        left: element.x,
                        top: element.y,
                        width: element.width,
                        height: element.height,
                        transform: element.rotation ? `rotate(${element.rotation}deg)` : undefined
                      }}
                      onClick={() => handleElementClick(element.id)}
                    >
                      {element.type === "text" && (
                        <div
                          className="w-full h-full flex items-center justify-center p-1 overflow-hidden"
                          style={{
                            color: element.fontColor,
                            fontSize: element.fontSize,
                            fontFamily: element.fontFamily,
                            fontWeight: element.fontWeight,
                            textAlign: element.textAlign as any,
                            backgroundColor: element.id.includes('background') ? 
                              (element.id.includes('top') ? '#000000' : 
                               element.id.includes('cta') ? '#ff6600' : 'transparent') : 'transparent',
                            whiteSpace: 'pre-line'
                          }}
                        >
                          {element.content}
                        </div>
                      )}
                      {element.type === "image" && (
                        <div className="w-full h-full flex items-center justify-center bg-gray-100 dark:bg-gray-700 border-2 border-dashed border-gray-300 dark:border-gray-600">
                          {element.content ? (
                            <img
                              src={element.content}
                              alt="Element"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="text-center text-gray-500 dark:text-gray-400">
                              <ImageIcon className="h-8 w-8 mx-auto mb-2" />
                              <p className="text-xs">이미지를 업로드하세요</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 우측 속성 패널 */}
            <div className="w-72 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700">
              <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  속성 편집
                </h3>
              </div>
              
              <ScrollArea className="h-full p-4">
                {selectedElementData ? (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                        {selectedElementData.type === "text" ? "텍스트 내용" : "이미지 URL"}
                      </label>
                      {selectedElementData.type === "text" ? (
                        <Textarea
                          value={selectedElementData.content}
                          onChange={(e) => updateElement(selectedElement!, { content: e.target.value })}
                          rows={3}
                        />
                      ) : (
                        <div className="space-y-2">
                          <Input
                            type="text"
                            placeholder="이미지 URL을 입력하거나 파일을 업로드하세요"
                            value={selectedElementData.content}
                            onChange={(e) => updateElement(selectedElement!, { content: e.target.value })}
                          />
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onload = (e) => {
                                  updateElement(selectedElement!, { content: e.target?.result as string });
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                            className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                          />
                        </div>
                      )}
                    </div>

                    {selectedElementData.type === "text" && (
                      <>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                              폰트 크기
                            </label>
                            <Input
                              type="number"
                              value={selectedElementData.fontSize || 16}
                              onChange={(e) => updateElement(selectedElement!, { fontSize: parseInt(e.target.value) })}
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                              색상
                            </label>
                            <Input
                              type="color"
                              value={selectedElementData.fontColor || "#000000"}
                              onChange={(e) => updateElement(selectedElement!, { fontColor: e.target.value })}
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                            폰트 굵기
                          </label>
                          <select
                            value={selectedElementData.fontWeight || "normal"}
                            onChange={(e) => updateElement(selectedElement!, { fontWeight: e.target.value })}
                            className="w-full p-2 border rounded-md"
                          >
                            <option value="normal">보통</option>
                            <option value="bold">굵게</option>
                            <option value="lighter">가늘게</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                            정렬
                          </label>
                          <select
                            value={selectedElementData.textAlign || "left"}
                            onChange={(e) => updateElement(selectedElement!, { textAlign: e.target.value })}
                            className="w-full p-2 border rounded-md"
                          >
                            <option value="left">왼쪽</option>
                            <option value="center">가운데</option>
                            <option value="right">오른쪽</option>
                          </select>
                        </div>
                      </>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                          X 위치
                        </label>
                        <Input
                          type="number"
                          value={selectedElementData.x}
                          onChange={(e) => updateElement(selectedElement!, { x: parseInt(e.target.value) })}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                          Y 위치
                        </label>
                        <Input
                          type="number"
                          value={selectedElementData.y}
                          onChange={(e) => updateElement(selectedElement!, { y: parseInt(e.target.value) })}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                          너비
                        </label>
                        <Input
                          type="number"
                          value={selectedElementData.width}
                          onChange={(e) => updateElement(selectedElement!, { width: parseInt(e.target.value) })}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                          높이
                        </label>
                        <Input
                          type="number"
                          value={selectedElementData.height}
                          onChange={(e) => updateElement(selectedElement!, { height: parseInt(e.target.value) })}
                        />
                      </div>
                    </div>

                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => deleteElement(selectedElement!)}
                      className="w-full"
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      삭제
                    </Button>
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <ImageIcon className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>요소를 선택하면<br />속성을 편집할 수 있습니다</p>
                  </div>
                )}

                {/* 배경 설정 */}
                <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                  <h4 className="text-sm font-medium mb-3 text-gray-700 dark:text-gray-300">배경 설정</h4>
                  <div>
                    <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                      배경색
                    </label>
                    <Input
                      type="color"
                      value={backgroundColor}
                      onChange={(e) => setBackgroundColor(e.target.value)}
                    />
                  </div>
                </div>
              </ScrollArea>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}