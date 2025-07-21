import { Search, Hash } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import type { ColumnData } from "@/lib/types";

interface ContentFormProps {
  data: ColumnData;
  onChange: (field: keyof ColumnData, value: any) => void;
  onLoadSample: () => void;
  onLoadKeywords: () => void;
  onLoadSearchIntent: () => void;
}

const categories = [
  { value: 'speech', label: '스피치' },
  { value: 'voice', label: '보이스' },
  { value: 'interview', label: '면접' },
  { value: 'successCase', label: '성공사례' },
  { value: 'speechTips', label: '스피치학원 팁' }
];

export default function ContentForm({ data, onChange, onLoadSample, onLoadKeywords, onLoadSearchIntent }: ContentFormProps) {
  const handleSubtitleChange = (index: number, value: string) => {
    const newSubtitles = [...data.subtitles];
    newSubtitles[index] = value;
    onChange('subtitles', newSubtitles);
  };

  return (
    <div className="space-y-6">
      {/* SEO & Content Info */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center">
            <Search className="mr-3 text-primary" size={20} />
            SEO & 콘텐츠 정보
          </CardTitle>
          <Button variant="ghost" size="sm" onClick={onLoadSample}>
            <div className="w-4 h-4 mr-1">💡</div>글감 추출기
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Main Keyword */}
          <div>
            <Label className="flex items-center">
              <Hash className="w-4 h-4 mr-1" />
              메인 키워드 <span className="text-red-500 ml-1">*</span>
            </Label>
            <Input
              value={data.mainKeyword}
              onChange={(e) => onChange('mainKeyword', e.target.value)}
              placeholder="예: 발표불안증"
            />
          </div>

          {/* Related Keywords */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label>연관 키워드</Label>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={onLoadKeywords}
                className="text-xs"
              >
                불러오기
              </Button>
            </div>
            <Textarea
              value={data.relatedKeywords}
              onChange={(e) => onChange('relatedKeywords', e.target.value)}
              placeholder="스피치, 긴장완화, 발표기법, 자신감, 프레젠테이션"
              rows={2}
            />
          </div>

          {/* Search Intent */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label>사용자 검색의도</Label>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={onLoadSearchIntent}
                className="text-xs"
              >
                불러오기
              </Button>
            </div>
            <Textarea
              value={data.searchIntent || ''}
              onChange={(e) => onChange('searchIntent', e.target.value)}
              placeholder="발표 불안을 극복하고 자신감 있게 발표하는 방법을 찾고 있음"
              rows={2}
            />
          </div>

          {/* Topic */}
          <div>
            <Label>주제</Label>
            <Input
              value={data.topic}
              onChange={(e) => onChange('topic', e.target.value)}
              placeholder="발표 불안 극복"
            />
          </div>

          {/* Title */}
          <div>
            <Label>
              제목 <span className="text-red-500">*</span>
            </Label>
            <Input
              value={data.title}
              onChange={(e) => onChange('title', e.target.value)}
              placeholder="발표불안증, 긴급할 때 사용하는 3가지"
            />
          </div>

          {/* Subtitles */}
          <div>
            <Label>소제목 (3개)</Label>
            <div className="space-y-2">
              {data.subtitles.map((subtitle, index) => (
                <Input
                  key={index}
                  value={subtitle}
                  onChange={(e) => handleSubtitleChange(index, e.target.value)}
                  placeholder={
                    index === 0 ? "긴장 이완 훈련" :
                    index === 1 ? "인지 재구조화 훈련" :
                    "시각화 훈련"
                  }
                />
              ))}
            </div>
          </div>

          {/* Category */}
          <div>
            <Label>
              카테고리 <span className="text-red-500">*</span>
            </Label>
            <Select value={data.category} onValueChange={(value) => onChange('category', value)}>
              <SelectTrigger>
                <SelectValue placeholder="카테고리 선택" />
              </SelectTrigger>
              <SelectContent>
                {categories.map(cat => (
                  <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div className="bg-primary/5 p-3 rounded-lg text-sm text-primary">
            💡 SEO 최적화: 목표 키워드는 제목에 1회, 본문에 5회 총 6회 사용됩니다
          </div>
        </CardContent>
      </Card>

      {/* Target & Problem Analysis */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <div className="w-5 h-5 mr-3 text-primary">🎯</div>
            타겟 및 문제 분석
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>
              타겟 독자 <span className="text-red-500">*</span>
            </Label>
            <Textarea
              value={data.targetAudience}
              onChange={(e) => onChange('targetAudience', e.target.value)}
              placeholder="회사에서 업무 보고 및 회의 발표를 앞두고 있는 사람"
              rows={3}
            />
          </div>

          <div>
            <Label>
              핵심 문제 <span className="text-red-500">*</span>
            </Label>
            <Textarea
              value={data.problem}
              onChange={(e) => onChange('problem', e.target.value)}
              placeholder="사람들 앞에서 심장이 두근거리고 떨림, 불안감이 있음"
              rows={3}
            />
          </div>

          <div>
            <Label>해결 방향</Label>
            <Textarea
              value={data.solution}
              onChange={(e) => onChange('solution', e.target.value)}
              placeholder="심리적인 연구를 바탕으로 본질적인 해결책을 알려줌"
              rows={3}
            />
          </div>

          <div>
            <Label>액션 유도</Label>
            <Input
              value={data.actionInduction}
              onChange={(e) => onChange('actionInduction', e.target.value)}
              placeholder="전문가를 찾는 방법에 대한 칼럼 읽게 만들기"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
