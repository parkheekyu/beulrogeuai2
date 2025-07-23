import { Building } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";
import type { BusinessProfile } from "@/lib/types";
import { useState, useEffect } from "react";

interface SavedProfile extends BusinessProfile {
  id: string;
  name: string;
  createdAt: Date;
}

interface BusinessProfileFormProps {
  profile: BusinessProfile;
  onChange: (field: keyof BusinessProfile, value: string) => void;
}

export default function BusinessProfileForm({ profile, onChange }: BusinessProfileFormProps) {
  const [savedProfiles, setSavedProfiles] = useState<SavedProfile[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState<string>("");

  // 저장된 프로필 로드
  useEffect(() => {
    const saved = localStorage.getItem('businessProfiles');
    if (saved) {
      try {
        const profiles = JSON.parse(saved);
        setSavedProfiles(profiles);
      } catch (error) {
        console.error('Failed to load saved profiles:', error);
      }
    }
  }, []);

  // 프로필 선택 시 자동 채우기
  const loadProfile = (profileId: string) => {
    const selectedProfile = savedProfiles.find(p => p.id === profileId);
    if (selectedProfile) {
      Object.keys(profile).forEach(key => {
        const typedKey = key as keyof BusinessProfile;
        onChange(typedKey, selectedProfile[typedKey] || '');
      });
      setSelectedProfileId(profileId);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Building className="mr-3 text-primary" size={20} />
          사업체/글쓴이 정보
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Profile Selection */}
        {savedProfiles.length > 0 && (
          <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex items-center justify-between mb-3">
              <Label className="text-sm font-medium">저장된 프로필 불러오기</Label>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSelectedProfileId("");
                  // 현재 선택된 프로필 새로고침
                  if (selectedProfileId) {
                    loadProfile(selectedProfileId);
                  }
                }}
              >
                <RefreshCw className="w-3 h-3 mr-2" />
                새로고침
              </Button>
            </div>
            <Select value={selectedProfileId} onValueChange={loadProfile}>
              <SelectTrigger>
                <SelectValue placeholder="프로필을 선택하세요" />
              </SelectTrigger>
              <SelectContent>
                {savedProfiles.map((savedProfile) => (
                  <SelectItem key={savedProfile.id} value={savedProfile.id}>
                    {savedProfile.name} - {savedProfile.businessName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label>글쓴이 이름</Label>
            <Input
              value={profile.writerName}
              onChange={(e) => onChange('writerName', e.target.value)}
              placeholder="남현준"
            />
          </div>

          <div>
            <Label>사업체명</Label>
            <Input
              value={profile.businessName}
              onChange={(e) => onChange('businessName', e.target.value)}
              placeholder="플러스스피치 학원"
            />
          </div>

          <div>
            <Label>직책</Label>
            <Input
              value={profile.position}
              onChange={(e) => onChange('position', e.target.value)}
              placeholder="대표원장"
            />
          </div>

          <div>
            <Label>연락처</Label>
            <Input
              value={profile.contact}
              onChange={(e) => onChange('contact', e.target.value)}
              placeholder="1588-1234"
            />
          </div>

          <div className="md:col-span-2">
            <Label>경력</Label>
            <Textarea
              value={profile.experience}
              onChange={(e) => onChange('experience', e.target.value)}
              placeholder="20여 년간 스피치를 연구하며 약 1만 명의 수강생분들과 함께 했습니다"
              rows={2}
            />
          </div>

          <div className="md:col-span-2">
            <Label>주요 성과</Label>
            <Textarea
              value={profile.achievements}
              onChange={(e) => onChange('achievements', e.target.value)}
              placeholder="최근 5년간 95.5%라는 만족도를 보이며, 강남지역에서 압도적인 인기를 얻고 있습니다"
              rows={2}
            />
          </div>

          <div className="md:col-span-2">
            <Label>전문 분야</Label>
            <Input
              value={profile.specialties}
              onChange={(e) => onChange('specialties', e.target.value)}
              placeholder="발표불안 극복, 스피치 교육, 보이스 트레이닝, 면접 코칭"
            />
          </div>

          <div className="md:col-span-2">
            <Label>차별화 포인트</Label>
            <Textarea
              value={profile.differentiators}
              onChange={(e) => onChange('differentiators', e.target.value)}
              placeholder="심리학 기반 접근법으로 근본적인 해결책 제시, 1:1 맞춤형 코칭 시스템"
              rows={2}
            />
          </div>

          <div className="md:col-span-2">
            <Label>자격증/인증</Label>
            <Input
              value={profile.credentials}
              onChange={(e) => onChange('credentials', e.target.value)}
              placeholder="스피치 지도사 1급, 심리상담사 2급, NLP 전문가"
            />
          </div>

          <div className="md:col-span-2">
            <Label>스토리텔링</Label>
            <Textarea
              value={profile.story || ''}
              onChange={(e) => onChange('story', e.target.value)}
              placeholder="예: 저 역시 20년 전, 처음 강단에 섰을 때를 생생히 기억합니다. 다리는 후들거리고, 목소리는 떨리고, 머릿속은 하얘졌죠. 그때의 저와 지금의 제가 다른 점이 있다면, 단지 그 불안을 다루는 방법을 알게 되었다는 것뿐입니다."
              rows={4}
            />
          </div>

          <div className="md:col-span-2">
            <Label>말투/어투</Label>
            <Textarea
              value={profile.writingStyle || ''}
              onChange={(e) => onChange('writingStyle', e.target.value)}
              placeholder="구체적인 예시를 작성해주세요 (예: '여러분, 오늘은 함께 이야기해볼까요?', '정말 중요한 포인트입니다', '제 경험상 말씀드리면', '실제로 많은 분들이 이런 고민을 하시더라고요')"
              rows={4}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
