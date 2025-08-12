import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Megaphone } from "lucide-react";
import type { CTASettings } from "@/lib/types";

interface CTASettingsProps {
  settings: CTASettings;
  onChange: (field: keyof CTASettings, value: string) => void;
}

export default function CTASettingsComponent({ settings, onChange }: CTASettingsProps) {
  if (!settings) {
    return null;
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Megaphone className="w-5 h-5 text-orange-600" />
          CTA 설정
        </CardTitle>
        <p className="text-sm text-slate-500">
          칼럼 끝부분에 들어갈 행동 유도 메시지를 설정하세요
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="cta-headline">CTA 헤드라인</Label>
          <Input
            id="cta-headline"
            value={settings.headline || ""}
            onChange={(e) => onChange("headline", e.target.value)}
            placeholder="예: 지금 바로 상담받아보세요!"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="cta-description">CTA 설명</Label>
          <Textarea
            id="cta-description"
            value={settings.description || ""}
            onChange={(e) => onChange("description", e.target.value)}
            placeholder="예: 전문가와 1:1 맞춤 상담을 통해 여러분의 목표를 달성하세요."
            rows={3}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="cta-button">버튼 텍스트</Label>
          <Input
            id="cta-button"
            value={settings.buttonText || ""}
            onChange={(e) => onChange("buttonText", e.target.value)}
            placeholder="예: 무료 상담 신청하기"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="cta-contact">연락처 정보</Label>
          <Input
            id="cta-contact"
            value={settings.contactInfo || ""}
            onChange={(e) => onChange("contactInfo", e.target.value)}
            placeholder="예: 카카오톡 ID: speech2024 또는 010-1234-5678"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="cta-urgency">긴급성 메시지 (선택)</Label>
          <Input
            id="cta-urgency"
            value={settings.urgency || ""}
            onChange={(e) => onChange("urgency", e.target.value)}
            placeholder="예: 이번 주 내 신청 시 20% 할인!"
          />
        </div>
      </CardContent>
    </Card>
  );
}