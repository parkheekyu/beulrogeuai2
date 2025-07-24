import { Building, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import type { BusinessProfile } from "@/lib/types";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

interface SavedProfile extends BusinessProfile {
  id: number;
  name: string;
  createdAt: string;
}

interface BusinessProfileFormProps {
  profile: BusinessProfile;
  onChange: (field: keyof BusinessProfile, value: string) => void;
}

export default function BusinessProfileForm({ profile, onChange }: BusinessProfileFormProps) {
  const [selectedProfileId, setSelectedProfileId] = useState<number | null>(null);

  // 사업체 프로필 목록 조회
  const { data: savedProfiles = [], isLoading } = useQuery({
    queryKey: ["/api/business-profiles"],
  });

  // 프로필 선택 시 자동 채우기
  const loadProfile = (profileId: number) => {
    const selectedProfile = savedProfiles.find(p => p.id === profileId);
    if (selectedProfile) {
      onChange('writerName', selectedProfile.writerName || '');
      onChange('businessName', selectedProfile.businessName || '');
      onChange('position', selectedProfile.position || '');
      onChange('experience', selectedProfile.experience || '');
      onChange('achievements', selectedProfile.achievements || '');
      onChange('specialties', selectedProfile.specialties || '');
      onChange('differentiators', selectedProfile.differentiators || '');
      onChange('credentials', selectedProfile.credentials || '');
      onChange('contact', selectedProfile.contact || '');
      onChange('story', selectedProfile.story || '');
      onChange('writingStyle', selectedProfile.writingStyle || '');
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
        {!isLoading && savedProfiles.length > 0 && (
          <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex items-center justify-between mb-3">
              <Label className="text-sm font-medium">저장된 프로필 불러오기</Label>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSelectedProfileId(null);
                  // 현재 선택된 프로필 새로고침
                  if (selectedProfileId) {
                    loadProfile(selectedProfileId);
                  }
                }}
              >
                <RefreshCw className="h-4 w-4 mr-1" />
                새로고침
              </Button>
            </div>
            <Select 
              value={selectedProfileId?.toString() || ""} 
              onValueChange={(value) => loadProfile(parseInt(value))}
            >
              <SelectTrigger>
                <SelectValue placeholder="프로필을 선택하세요" />
              </SelectTrigger>
              <SelectContent>
                {savedProfiles.map(savedProfile => (
                  <SelectItem key={savedProfile.id} value={savedProfile.id.toString()}>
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
            <Label>경력사항</Label>
            <Textarea
              value={profile.experience}
              onChange={(e) => onChange('experience', e.target.value)}
              placeholder="15년간 스피치 전문교육, 1000명 이상 지도"
              rows={2}
            />
          </div>

          <div className="md:col-span-2">
            <Label>주요 성과</Label>
            <Textarea
              value={profile.achievements}
              onChange={(e) => onChange('achievements', e.target.value)}
              placeholder="95% 이상 만족도, 취업면접 합격률 90%"
              rows={2}
            />
          </div>

          <div className="md:col-span-2">
            <Label>전문분야</Label>
            <Textarea
              value={profile.specialties}
              onChange={(e) => onChange('specialties', e.target.value)}
              placeholder="발표불안, 면접 스피치, 비즈니스 커뮤니케이션"
              rows={2}
            />
          </div>

          <div className="md:col-span-2">
            <Label>차별화 요소</Label>
            <Textarea
              value={profile.differentiators}
              onChange={(e) => onChange('differentiators', e.target.value)}
              placeholder="개인 맞춤형 1:1 코칭, 실전 중심 커리큘럼"
              rows={2}
            />
          </div>

          <div>
            <Label>자격증/인증</Label>
            <Input
              value={profile.credentials}
              onChange={(e) => onChange('credentials', e.target.value)}
              placeholder="스피치 지도사 1급, 커뮤니케이션 전문가"
            />
          </div>

          <div className="md:col-span-2">
            <Label>개인 스토리</Label>
            <Textarea
              value={profile.story}
              onChange={(e) => onChange('story', e.target.value)}
              placeholder="처음 발표를 두려워했던 학생이 당당하게 프레젠테이션하는 모습을 보며..."
              rows={3}
            />
          </div>

          <div className="md:col-span-2">
            <Label>말투/어투</Label>
            <Textarea
              value={profile.writingStyle}
              onChange={(e) => onChange('writingStyle', e.target.value)}
              placeholder="예: 친근하고 따뜻한 어조로, 전문적이지만 쉽게 설명하는 스타일"
              rows={2}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}