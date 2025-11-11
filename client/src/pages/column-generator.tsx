import { useState, useEffect } from "react";
import { Save, ChevronDown, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import AiAutoFill from "@/components/column/ai-auto-fill";
import ContentForm from "@/components/column/content-form";
import BusinessProfileForm from "@/components/column/business-profile-form";
import PdfUpload from "@/components/column/pdf-upload";
import ContentDeveloper from "@/components/column/content-developer";
import CTASettingsComponent from "@/components/column/cta-settings";
import CanvasChatInterface from "@/components/column/canvas-chat-interface";
import SaveDialog from "@/components/column/save-dialog";


import type { ColumnData, BusinessProfile, KeywordAnalysis, GeneratedColumn, CTASettings } from "@/lib/types";

export default function ColumnGenerator() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [pdfContent, setPdfContent] = useState("");
  const [showCanvas, setShowCanvas] = useState(false);
  const { toast } = useToast();

  const [columnData, setColumnData] = useState<ColumnData>({
    mainKeyword: '',
    relatedKeywords: '',
    searchIntent: '',
    topic: '',
    title: '',
    subtitles: ['', '', ''],
    category: '',
    targetAudience: '',
    problem: '',
    solution: '',
    actionInduction: '',
    businessProfile: {
      writerName: '',
      businessName: '',
      position: '',
      experience: '',
      achievements: '',
      specialties: '',
      differentiators: '',
      credentials: '',
      contact: '',
      story: ''
    },
    ctaSettings: {
      headline: '',
      description: '',
      buttonText: '',
      contactInfo: '',
      urgency: ''
    }
  });

  const [generatedColumn, setGeneratedColumn] = useState<GeneratedColumn | null>(null);
  const [researchData, setResearchData] = useState<any>(null);
  const [showPromptDialog, setShowPromptDialog] = useState(false);
  const [customPrompt, setCustomPrompt] = useState('');
  const [defaultPromptTemplate, setDefaultPromptTemplate] = useState('');
  const [savedPrompts, setSavedPrompts] = useState<any[]>([]);
  const [promptName, setPromptName] = useState('');
  const [contentType, setContentType] = useState<'brand_blog' | 'review' | 'column'>('brand_blog');

  // Load data from localStorage on component mount
  useEffect(() => {
    // 글감 추출기에서 온 일회성 데이터 먼저 확인
    const savedData = localStorage.getItem('columnData');
    if (savedData) {
      try {
        const parsedData = JSON.parse(savedData);
        setColumnData(parsedData);
        // Clear the localStorage after loading
        localStorage.removeItem('columnData');
        toast({
          title: "글감 데이터 로드 완료",
          description: "글감 추출기에서 선택한 데이터가 자동으로 입력되었습니다",
        });
        return; // 일회성 데이터가 있으면 저장된 진행상황은 무시
      } catch (error) {
        console.error('Error loading column data:', error);
      }
    }

    // 진행상황 복원
    const progressData = localStorage.getItem('columnGeneratorProgress');
    if (progressData) {
      try {
        const parsedData = JSON.parse(progressData);
        setColumnData(parsedData.columnData || parsedData);
        setResearchData(parsedData.researchData || null);
        setGeneratedColumn(parsedData.generatedColumn || null);
      } catch (error) {
        console.error('Error loading progress data:', error);
      }
    }
  }, [toast]);

  // 데이터 변경 시마다 진행상황 자동 저장
  useEffect(() => {
    const saveProgress = setTimeout(() => {
      localStorage.setItem('columnGeneratorProgress', JSON.stringify({
        columnData,
        researchData,
        generatedColumn
      }));
    }, 1000); // 1초 디바운스

    return () => clearTimeout(saveProgress);
  }, [columnData, researchData, generatedColumn]);

  const handleDataChange = (field: keyof ColumnData, value: any) => {
    setColumnData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleBusinessProfileChange = (field: keyof BusinessProfile, value: string) => {
    setColumnData(prev => ({
      ...prev,
      businessProfile: {
        ...prev.businessProfile,
        [field]: value
      }
    }));
  };

  const handleCTASettingsChange = (field: keyof CTASettings, value: string) => {
    setColumnData(prev => ({
      ...prev,
      ctaSettings: {
        ...prev.ctaSettings,
        [field]: value
      }
    }));
  };

  const handleAutoFillData = (data: Partial<ColumnData>) => {
    setColumnData(prev => ({
      ...prev,
      ...data
    }));
  };

  const loadFromContentExtractor = async () => {
    toast({
      title: "글감 추출기에서 데이터를 가져오려면",
      description: "글감 추출기 탭에서 글감을 선택하고 눈 아이콘을 클릭하세요",
    });
  };

  const loadKeywordsFromAnalyzer = () => {
    // 키워드 분석기에서 저장된 결과 불러오기
    const keywordData = localStorage.getItem('keywordAnalysisResult');
    if (keywordData) {
      try {
        const parsedData = JSON.parse(keywordData);
        
        let keywords = '';
        let keywordCount = 0;
        
        // 우선적으로 형태소 분석 결과(morpheme_pairs) 사용
        if (parsedData.morpheme_pairs && parsedData.morpheme_pairs.length > 0) {
          keywords = parsedData.morpheme_pairs
            .slice(0, 15) // 상위 15개만 선택
            .map((pair: {keyword2: string}) => pair.keyword2)
            .filter(Boolean) // 빈 값 제거
            .join(', ');
          keywordCount = parsedData.morpheme_pairs.length;
          
          setColumnData(prev => ({
            ...prev,
            relatedKeywords: keywords
          }));
          
          toast({
            title: "추천 키워드 불러오기 완료",
            description: `형태소 분석 결과 ${keywordCount}개 중 상위 15개를 불러왔습니다`,
          });
          
        } else if (parsedData.word_frequency && parsedData.word_frequency.length > 0) {
          // 대안으로 word_frequency 사용 (배열 형태)
          keywords = parsedData.word_frequency
            .slice(0, 20) // 상위 20개만 선택
            .map((item: {word: string, count: number}) => item.word)
            .join(', ');
          keywordCount = parsedData.word_frequency.length;
          
          setColumnData(prev => ({
            ...prev,
            relatedKeywords: keywords
          }));
          
          toast({
            title: "키워드 불러오기 완료",
            description: `단어 빈도 분석 결과 ${keywordCount}개 중 상위 20개를 불러왔습니다`,
          });
          
        } else if (parsedData.word_frequency && typeof parsedData.word_frequency === 'object') {
          // 대안으로 word_frequency 사용 (객체 형태)
          const keywordEntries = Object.entries(parsedData.word_frequency)
            .sort(([,a], [,b]) => (b as number) - (a as number))
            .slice(0, 20);
          
          keywords = keywordEntries.map(([word]) => word).join(', ');
          keywordCount = Object.keys(parsedData.word_frequency).length;
          
          setColumnData(prev => ({
            ...prev,
            relatedKeywords: keywords
          }));
          
          toast({
            title: "키워드 불러오기 완료",
            description: `단어 빈도 분석 결과 ${keywordCount}개 중 상위 20개를 불러왔습니다`,
          });
          
        } else {
          toast({
            title: "키워드 없음",
            description: "키워드 분석기에서 분석된 결과가 없습니다. 먼저 키워드 분석을 진행해주세요.",
            variant: "destructive"
          });
        }
      } catch (error) {
        toast({
          title: "불러오기 실패",
          description: "키워드 분석 데이터를 불러오는데 실패했습니다.",
          variant: "destructive"
        });
      }
    } else {
      toast({
        title: "분석 결과 없음",
        description: "키워드 분석기에서 분석을 먼저 진행해주세요.",
        variant: "destructive"
      });
    }
  };

  const loadSearchIntentFromAnalyzer = () => {
    // 키워드 분석기에서 저장된 검색의도 불러오기
    const keywordData = localStorage.getItem('keywordAnalysisResult');
    if (keywordData) {
      try {
        const parsedData = JSON.parse(keywordData);
        if (parsedData.search_intent) {
          setColumnData(prev => ({
            ...prev,
            searchIntent: parsedData.search_intent
          }));
          
          toast({
            title: "검색의도 불러오기 완료",
            description: "키워드 분석기에서 파악한 사용자 검색의도를 불러왔습니다",
          });
        } else {
          toast({
            title: "검색의도 없음",
            description: "키워드 분석기에서 검색의도가 파악되지 않았습니다.",
            variant: "destructive"
          });
        }
      } catch (error) {
        toast({
          title: "불러오기 실패",
          description: "검색의도 데이터를 불러오는데 실패했습니다.",
          variant: "destructive"
        });
      }
    } else {
      toast({
        title: "분석 결과 없음",
        description: "키워드 분석기에서 분석을 먼저 진행해주세요.",
        variant: "destructive"
      });
    }
  };

  const generateColumn = async (additionalPrompt?: string) => {
    if (!columnData.mainKeyword || !columnData.title || !columnData.category || !columnData.targetAudience || !columnData.problem) {
      toast({
        title: "필수 항목을 모두 입력해주세요",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);
    setShowCanvas(true); // 생성 시작할 때 캔버스 표시

    try {
      const response = await fetch("/api/columns/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...columnData,
          pdfContent: pdfContent || undefined,
          researchData: researchData || undefined,
          additionalPrompt: additionalPrompt || undefined,
          customPrompt: additionalPrompt || undefined
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json() as GeneratedColumn;
      setGeneratedColumn(result);

    } catch (error) {
      console.error('Column generation error:', error);
      toast({
        title: "칼럼 생성 중 오류가 발생했습니다",
        description: error instanceof Error ? error.message : "알 수 없는 오류가 발생했습니다",
        variant: "destructive",
      });
      throw error;
    } finally {
      setIsGenerating(false);
    }
  };

  const resetForm = () => {
    setColumnData({
      mainKeyword: '',
      relatedKeywords: '',
      searchIntent: '',
      topic: '',
      title: '',
      subtitles: ['', '', ''],
      category: '',
      targetAudience: '',
      problem: '',
      solution: '',
      actionInduction: '',
      businessProfile: {
        writerName: '',
        businessName: '',
        position: '',
        experience: '',
        achievements: '',
        specialties: '',
        differentiators: '',
        credentials: '',
        contact: '',
        story: ''
      },
      ctaSettings: {
        headline: '',
        description: '',
        buttonText: '',
        contactInfo: '',
        urgency: ''
      }
    });
    setGeneratedColumn(null);
    setPdfContent('');
    setResearchData(null);

    toast({
      title: "모든 입력이 초기화되었습니다",
    });
  };

  const saveProgress = () => {
    localStorage.setItem('columnGeneratorData', JSON.stringify(columnData));
    toast({
      title: "진행상황이 저장되었습니다",
    });
  };

  const handleLoadData = (loadedData: any) => {
    setColumnData(loadedData);
    toast({
      title: "데이터 불러오기 완료",
      description: "저장된 데이터를 성공적으로 불러왔습니다.",
    });
  };



  if (showCanvas) {
    return (
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6">
          <div>
            <h1 className="text-xl font-bold text-slate-800">칼럼 생성기</h1>
            <p className="text-sm text-slate-500">AI 생성된 칼럼 결과</p>
          </div>
          <div className="flex items-center space-x-4">
            <Button 
              onClick={() => setShowCanvas(false)} 
              variant="outline"
              disabled={isGenerating}
            >
              폼으로 돌아가기
            </Button>
          </div>
        </header>

        {/* Canvas Content */}
        <main className="flex-1 overflow-hidden">
          <div className="h-full p-6">
            {generatedColumn?.content ? (
              <div className="h-full bg-white rounded-lg border border-slate-200 overflow-hidden">
                <div className="h-full flex flex-col">
                  {/* Content Header */}
                  <div className="flex items-center justify-between p-4 border-b bg-slate-50">
                    <div className="flex items-center gap-3">
                      <div>
                        <h3 className="font-medium text-slate-800">생성된 칼럼</h3>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-slate-500">
                            글자수: {generatedColumn.wordCount}자
                          </span>
                          <span className={`text-xs px-2 py-1 rounded ${
                            generatedColumn.wordCount <= 2500 
                              ? 'bg-green-100 text-green-600' 
                              : 'bg-red-100 text-red-600'
                          }`}>
                            {generatedColumn.wordCount <= 2500 ? '적정' : '초과'}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    <Button
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(generatedColumn.content);
                          toast({
                            title: "복사 완료",
                            description: "칼럼 내용이 클립보드에 복사되었습니다.",
                          });
                        } catch (err) {
                          toast({
                            title: "복사 실패",
                            description: "클립보드 복사에 실패했습니다.",
                            variant: "destructive",
                          });
                        }
                      }}
                      variant="outline"
                      size="sm"
                    >
                      복사
                    </Button>
                  </div>

                  {/* Content */}
                  <div className="flex-1 overflow-auto p-6">
                    <div className="prose prose-slate max-w-none">
                      <div className="whitespace-pre-wrap font-medium leading-relaxed text-slate-800">
                        {generatedColumn.content}
                      </div>
                    </div>
                  </div>

                  {/* Chat Interface in Canvas */}
                  <div className="border-t bg-slate-50 p-4">
                    <div className="max-w-4xl mx-auto">
                      <CanvasChatInterface 
                        onMessage={async (message: string) => {
                          await generateColumn(message);
                        }}
                        isGenerating={isGenerating}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-full flex items-center justify-center">
                <div className="text-center">
                  <div className="w-12 h-12 animate-spin mx-auto mb-4 border-4 border-blue-600 border-t-transparent rounded-full"></div>
                  <h3 className="text-lg font-medium mb-2">AI가 칼럼을 생성하고 있습니다</h3>
                  <p className="text-sm text-slate-500">
                    잠시만 기다려주세요. 고품질 콘텐츠를 생성하는 중입니다...
                  </p>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6">
        <div className="flex items-center gap-6">
          <div>
            <h1 className="text-xl font-bold text-slate-800">칼럼 생성기</h1>
            <p className="text-sm text-slate-500">AI 기반 전문 칼럼 자동 생성</p>
          </div>
          
          {/* 글쓰기 유형 선택 */}
          <div className="flex items-center gap-2 ml-8">
            <label className="text-sm font-medium text-slate-600">글쓰기 유형:</label>
            <select
              value={contentType}
              onChange={(e) => setContentType(e.target.value as 'brand_blog' | 'review' | 'column')}
              className="px-4 py-2 border border-slate-300 rounded-lg text-sm bg-white hover:border-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              data-testid="select-content-type"
            >
              <option value="brand_blog">브랜드블로그</option>
              <option value="review">리뷰</option>
              <option value="column">일반 칼럼</option>
            </select>
          </div>
        </div>
        <div className="flex items-center space-x-4">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                disabled={isGenerating || !columnData.mainKeyword || !columnData.title}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {isGenerating ? "생성 중..." : "칼럼 생성하기"}
                <ChevronDown className="w-4 h-4 ml-2" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => generateColumn()}>
                기본 프롬프트로 생성
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={async () => {
                // 기본 프롬프트 템플릿과 저장된 프롬프트들 가져오기
                try {
                  const [templateResponse, promptsResponse, defaultResponse] = await Promise.all([
                    fetch('/api/columns/prompt-template'),
                    fetch(`/api/custom-prompts?contentType=${contentType}`),
                    fetch(`/api/custom-prompts/default?contentType=${contentType}`)
                  ]);
                  
                  if (templateResponse.ok) {
                    const data = await templateResponse.json();
                    setDefaultPromptTemplate(data.promptTemplate);
                  }
                  
                  if (promptsResponse.ok) {
                    const data = await promptsResponse.json();
                    setSavedPrompts(data);
                  }
                  
                  if (defaultResponse.ok) {
                    const data = await defaultResponse.json();
                    if (data.defaultPrompt) {
                      setCustomPrompt(data.defaultPrompt.content);
                    } else {
                      setCustomPrompt('');
                    }
                  }
                } catch (error) {
                  console.error('Error fetching prompts:', error);
                }
                setShowPromptDialog(true);
              }}>
                <Settings className="w-4 h-4 mr-2" />
                프롬프트 수정하기
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          
          {generatedColumn && (
            <Button 
              onClick={() => setShowCanvas(true)} 
              disabled={isGenerating}
              className="bg-green-600 hover:bg-green-700"
            >
              생성된 칼럼 보기
            </Button>
          )}
          
          <SaveDialog 
            columnData={columnData}
            onLoadData={handleLoadData}
          >
            <Button disabled={isGenerating} variant="outline" data-testid="button-save-load">
              <Save className="w-4 h-4 mr-2" />
              저장/불러오기
            </Button>
          </SaveDialog>
        </div>
      </header>

      {/* Content Area */}
      <main className="flex-1 overflow-auto p-6">
        <div className="space-y-6">
          {/* AI Auto-Fill Section */}
          <AiAutoFill onDataFilled={handleAutoFillData} />

          <ContentForm 
            data={columnData}
            onChange={handleDataChange}
            onLoadSample={loadFromContentExtractor}
            onLoadKeywords={loadKeywordsFromAnalyzer}
            onLoadSearchIntent={loadSearchIntentFromAnalyzer}
          />
          
          <BusinessProfileForm 
            profile={columnData.businessProfile}
            onChange={handleBusinessProfileChange}
          />

          <CTASettingsComponent 
            settings={columnData.ctaSettings}
            onChange={handleCTASettingsChange}
          />

          <ContentDeveloper 
            columnData={columnData}
            researchData={researchData}
            onResearchComplete={setResearchData}
          />

          <PdfUpload onContentExtracted={setPdfContent} />
        </div>
      </main>

      {/* 프롬프트 수정 다이얼로그 */}
      <Dialog open={showPromptDialog} onOpenChange={setShowPromptDialog}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>글쓰기 프롬프트 수정</DialogTitle>
            <DialogDescription>
              AI가 칼럼을 생성할 때 사용할 프롬프트를 수정할 수 있습니다. 현재 사용 중인 프롬프트가 기본값으로 표시됩니다.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {/* 현재 글쓰기 유형 표시 */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center gap-2">
                <div className="text-sm font-medium text-blue-900">현재 유형:</div>
                <div className="text-sm font-bold text-blue-700">
                  {contentType === 'brand_blog' && '브랜드블로그'}
                  {contentType === 'review' && '리뷰'}
                  {contentType === 'column' && '일반 칼럼'}
                </div>
              </div>
              <div className="text-xs text-blue-600 mt-1">
                이 유형에 맞는 프롬프트만 표시됩니다
              </div>
            </div>
            
            {/* 저장된 프롬프트 목록 */}
            {savedPrompts.length > 0 && (
              <div className="space-y-2">
                <label className="text-sm font-medium">저장된 {
                  contentType === 'brand_blog' ? '브랜드블로그' :
                  contentType === 'review' ? '리뷰' :
                  '일반 칼럼'
                } 프롬프트</label>
                <div className="flex flex-wrap gap-2">
                  {savedPrompts.map((prompt) => (
                    <Button
                      key={prompt.id}
                      variant={prompt.isDefault ? "default" : "outline"}
                      size="sm"
                      onClick={() => setCustomPrompt(prompt.content)}
                      className="text-xs"
                      data-testid={`button-prompt-${prompt.id}`}
                    >
                      {prompt.name}
                      {prompt.isDefault && " ⭐"}
                    </Button>
                  ))}
                </div>
              </div>
            )}
            
            {/* 프롬프트 입력 영역 */}
            <div className="space-y-2">
              <label className="text-sm font-medium">프롬프트 내용</label>
              <Textarea
                value={customPrompt || defaultPromptTemplate}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder="프롬프트를 입력하세요..."
                className="min-h-[400px] font-mono text-sm"
              />
            </div>
            
            {/* 프롬프트 저장 */}
            <div className="flex items-center space-x-2">
              <input
                type="text"
                value={promptName}
                onChange={(e) => setPromptName(e.target.value)}
                placeholder="프롬프트 이름"
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  if (!promptName.trim() || !customPrompt.trim()) {
                    alert('프롬프트 이름과 내용을 모두 입력해주세요.');
                    return;
                  }
                  
                  try {
                    const response = await fetch('/api/custom-prompts', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        name: promptName,
                        content: customPrompt,
                        contentType: contentType,
                        isDefault: false
                      })
                    });
                    
                    if (response.ok) {
                      const newPrompt = await response.json();
                      setSavedPrompts([...savedPrompts, newPrompt]);
                      setPromptName('');
                      alert('프롬프트가 저장되었습니다.');
                    }
                  } catch (error) {
                    console.error('Error saving prompt:', error);
                  }
                }}
              >
                저장
              </Button>
            </div>
            
            <div className="flex justify-end space-x-2">
              <Button
                variant="outline"
                onClick={() => {
                  setCustomPrompt('');
                  setPromptName('');
                  setShowPromptDialog(false);
                }}
              >
                취소
              </Button>
              <Button
                onClick={() => {
                  setShowPromptDialog(false);
                  generateColumn(customPrompt || undefined);
                }}
                disabled={isGenerating}
              >
                이 프롬프트로 생성
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
