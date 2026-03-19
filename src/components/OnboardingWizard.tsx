import React, { useState } from 'react';

const steps = [
  { label: '选择模型/密钥或本地模型路径', section: 'api' },
  { label: '设置数据目录与加密密码', section: 'memory' },
  { label: '选主题与声音', section: 'theme' },
  { label: '创建第一份人格卡', section: 'persona' },
];

type WizardProps = {
  open: boolean;
  onFinish: () => void;
  onStepClick: (step: string) => void;
  messageCount: number;
  personaCount: number;
};

export function OnboardingWizard({ open, onFinish, onStepClick, messageCount, personaCount }: WizardProps) {
  const [selectedGender, setSelectedGender] = useState<'male' | 'female' | null>(null);

  if (!open) return null;

  function handleGenderSelect(gender: 'male' | 'female') {
    setSelectedGender(gender);
    onStepClick(`gender:${gender}`);
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 40 }}>
      <div className="card" style={{ width: 720, padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontWeight: 700, fontSize: 18 }}>欢迎使用</div>
          <button className="button-ghost" onClick={onFinish}>跳过</button>
        </div>
        <div style={{ color: 'var(--color-subtext)', marginTop: 6 }}>
          当前示例消息 {messageCount} 条 · 人格 {personaCount} 个
        </div>
        <div style={{ marginTop: 12, display: 'grid', gap: 12 }}>
          {/* Step 1: 性别选择 */}
          <div
            className="card"
            style={{
              padding: 16,
              border: '1px dashed var(--color-border)',
              cursor: 'default',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <div className="badge">Step 1</div>
              <div style={{ flex: 1, fontWeight: 500 }}>选择你的 AI 伴侣性别</div>
            </div>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
              <button
                className="card"
                onClick={() => handleGenderSelect('female')}
                style={{
                  flex: 1,
                  padding: '16px 20px',
                  border: selectedGender === 'female' ? '2px solid var(--color-primary)' : '1px solid var(--color-border)',
                  background: selectedGender === 'female' ? 'var(--color-primary)' + '18' : 'transparent',
                  cursor: 'pointer',
                  textAlign: 'center',
                  transition: 'all 150ms ease',
                  borderRadius: 12,
                }}
              >
                <div style={{ fontSize: 32, marginBottom: 6 }}>👩</div>
                <div style={{ fontWeight: 600, fontSize: 15 }}>女友</div>
                <div style={{ fontSize: 12, color: 'var(--color-subtext)', marginTop: 4 }}>温柔、甜系、文艺…多种风格</div>
              </button>
              <button
                className="card"
                onClick={() => handleGenderSelect('male')}
                style={{
                  flex: 1,
                  padding: '16px 20px',
                  border: selectedGender === 'male' ? '2px solid var(--color-primary)' : '1px solid var(--color-border)',
                  background: selectedGender === 'male' ? 'var(--color-primary)' + '18' : 'transparent',
                  cursor: 'pointer',
                  textAlign: 'center',
                  transition: 'all 150ms ease',
                  borderRadius: 12,
                }}
              >
                <div style={{ fontSize: 32, marginBottom: 6 }}>👨</div>
                <div style={{ fontWeight: 600, fontSize: 15 }}>男友</div>
                <div style={{ fontSize: 12, color: 'var(--color-subtext)', marginTop: 4 }}>沉稳、阳光、文艺…多种风格</div>
              </button>
            </div>
          </div>

          {/* Step 2~5: 原有步骤，序号+1 */}
          {steps.map((s, idx) => (
            <div
              key={s.section}
              className="card"
              onClick={() => onStepClick(s.section)}
              style={{
                padding: 12,
                border: '1px dashed var(--color-border)',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                cursor: 'pointer',
                transition: 'all 120ms ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--color-primary)')}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--color-border)')}
            >
              <div className="badge">Step {idx + 2}</div>
              <div style={{ flex: 1 }}>{s.label}</div>
              <div style={{ color: 'var(--color-primary)', fontSize: 18 }}>→</div>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
          <button className="button-ghost" onClick={onFinish}>稍后再说</button>
          <button className="button-primary" onClick={onFinish}>开始体验</button>
        </div>
      </div>
    </div>
  );
}
