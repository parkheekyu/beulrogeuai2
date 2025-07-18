import { Building } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { BusinessProfile } from "@/lib/types";

interface BusinessProfileFormProps {
  profile: BusinessProfile;
  onChange: (field: keyof BusinessProfile, value: string) => void;
}

export default function BusinessProfileForm({ profile, onChange }: BusinessProfileFormProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Building className="mr-3 text-primary" size={20} />
          사업체/글쓴이 정보
        </CardTitle>
      </CardHeader>
      <CardContent>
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
        </div>
      </CardContent>
    </Card>
  );
}
