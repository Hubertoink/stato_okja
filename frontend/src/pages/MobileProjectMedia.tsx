import { useState } from 'react';
import { Check, ChevronRight, ImagePlus, Plus, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Modal from '@/components/Modal';
import ProtectedImage from '@/components/ProtectedImage';
import { Button } from '@/components/ui/Button';
import { ColorPicker } from '@/components/ui/ColorPicker';
import { Input } from '@/components/ui/Field';
import { autoT } from '@/i18n/auto';
import { PROJECT_TEMPLATES, type ProjectTemplate } from '@/lib/projectTemplates';

const palette = ['#2563eb', '#ec4899', '#10b981', '#8b5cf6', '#f59e0b', '#14b8a6'];

export default function MobileProjectMedia({
  image,
  color,
  busy,
  onColor,
  onImage,
  onRemove,
}: {
  image?: string | null;
  color: string;
  busy: boolean;
  onColor: (value: string) => void;
  onImage: (source: File | ProjectTemplate['image']) => void;
  onRemove: () => void;
}) {
  const { t } = useTranslation('common');
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState(false);
  const select = (source: File | ProjectTemplate['image']) => {
    setOpen(false);
    onImage(source);
  };

  return (
    <div className="me-media">
      <strong>{autoT('ui_89b7957dae43')}</strong>
      <div className="me-swatches">
        {palette.map((value) => (
          <Button
            key={value}
            variant="ghost"
            aria-label={value}
            aria-pressed={color.toLowerCase() === value}
            onClick={() => {
              onColor(value);
              setCustom(false);
            }}
          >
            <span style={{ backgroundColor: value }}>
              {color.toLowerCase() === value && <Check size={16} />}
            </span>
          </Button>
        ))}
        <Button
          variant="ghost"
          aria-label={t('mobileEditor.color')}
          aria-expanded={custom}
          onClick={() => setCustom(!custom)}
        >
          <span style={{ backgroundColor: color }}>
            <Plus size={16} />
          </span>
        </Button>
      </div>
      {custom && <ColorPicker id="project-color" value={color} onChange={onColor} />}
      <strong>{t('mobileEditor.image')}</strong>
      {image && (
        <ProtectedImage
          src={image}
          alt={t('mobileEditor.image')}
          className="h-36 w-full rounded-xl object-cover"
        />
      )}
      <div className="flex items-center gap-1">
        <Button variant="ghost" className="me-image" onClick={() => setOpen(true)} disabled={busy}>
          <ImagePlus />
          <span>
            {t(
              busy ? 'mobileEditor.upload' : image ? 'mobileEditor.change' : 'mobileEditor.choose',
            )}
            {!image && !busy && <small>{t('mobileEditor.own')}</small>}
          </span>
          <ChevronRight />
        </Button>
        {image && (
          <Button
            variant="danger-ghost"
            size="icon-touch"
            disabled={busy}
            onClick={onRemove}
            aria-label={autoT('ui_f78b6376e028')}
          >
            <Trash2 />
          </Button>
        )}
      </div>
      {open && (
        <Modal open onClose={() => setOpen(false)} title={t('mobileEditor.choose')} variant="form">
          <div className="mobile-editor-picker">
            <label className="me-image relative">
              <Input
                type="file"
                accept="image/*"
                aria-label={t('mobileEditor.device')}
                className="absolute inset-0 h-full cursor-pointer opacity-0"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) select(file);
                }}
              />
              <ImagePlus />
              <span>
                {t('mobileEditor.device')}
                <small>JPG, PNG, WebP</small>
              </span>
              <ChevronRight />
            </label>
            <strong>{t('mobileEditor.motifs')}</strong>
            <div className="me-motifs">
              {PROJECT_TEMPLATES.map((template) => (
                <Button key={template.key} variant="ghost" onClick={() => select(template.image)}>
                  <img src={template.image.previewUrl} alt="" />
                  {template.label}
                </Button>
              ))}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
