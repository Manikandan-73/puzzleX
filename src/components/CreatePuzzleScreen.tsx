import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Crop,
  ImagePlus,
  RotateCw,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { PuzzleArtwork, WoodTheme } from '../types/puzzle';
import { BUILT_IN_PUZZLES } from '../data/puzzles';
import { renderCroppedMasterImage } from '../utils/jigsawEngine';
import { BrassButton, MetallicIconButton, WoodPanel } from './WoodUI';

interface CreatePuzzleScreenProps {
  woodTheme: WoodTheme;
  onConfirmArtwork: (artwork: PuzzleArtwork, saveToCustom: boolean) => void;
  onBack: () => void;
}

const ACCEPTED_MIME = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const ACCEPTED_EXT = /\.(jpe?g|png|webp)$/i;
const MAX_FILE_BYTES = 20 * 1024 * 1024; // 20 MB

export const CreatePuzzleScreen: React.FC<CreatePuzzleScreenProps> = ({
  woodTheme,
  onConfirmArtwork,
  onBack,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [sourceImageUrl, setSourceImageUrl] = useState<string | null>(null);
  const [title, setTitle] = useState('My Custom Jigsaw');
  const [isCustomUpload, setIsCustomUpload] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [processing, setProcessing] = useState(false);

  // Crop & Adjust state
  const [aspect, setAspect] = useState<'1:1' | '4:3' | '3:4'>('1:1');
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0); // -1..1
  const [offsetY, setOffsetY] = useState(0); // -1..1
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0);

  const panDragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null
  );

  const handleFile = (file: File) => {
    setErrorMsg(null);
    const validType = ACCEPTED_MIME.includes(file.type) || ACCEPTED_EXT.test(file.name);
    if (!validType) {
      setErrorMsg('Unsupported file format. Please upload a JPG, JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setErrorMsg('Image exceeds 20 MB limit. Please choose a smaller image file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      // Validate image actually decodes cleanly
      const probe = new Image();
      probe.onload = () => {
        setSourceImageUrl(dataUrl);
        setIsCustomUpload(true);
        const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
        setTitle(cleanName || 'My Custom Jigsaw');
        setZoom(1);
        setOffsetX(0);
        setOffsetY(0);
        setRotation(0);
      };
      probe.onerror = () => {
        setErrorMsg('Could not decode this image file. Please try another photo.');
      };
      probe.src = dataUrl;
    };
    reader.onerror = () => {
      setErrorMsg('Failed to read the selected file.');
    };
    reader.readAsDataURL(file);
  };

  const handleDropFile = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handlePickBuiltIn = (art: PuzzleArtwork) => {
    setErrorMsg(null);
    setSourceImageUrl(art.imageUrl);
    setIsCustomUpload(false);
    setTitle(art.title);
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
    setRotation(0);
  };

  const handleCropPointerDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    panDragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: offsetX,
      origY: offsetY,
    };
  };

  const handleCropPointerMove = (e: React.PointerEvent) => {
    if (!panDragRef.current) return;
    const dx = e.clientX - panDragRef.current.startX;
    const dy = e.clientY - panDragRef.current.startY;
    const sensitivity = 0.008;
    setOffsetX(Math.max(-1, Math.min(1, panDragRef.current.origX + dx * sensitivity)));
    setOffsetY(Math.max(-1, Math.min(1, panDragRef.current.origY + dy * sensitivity)));
  };

  const handleCropPointerUp = () => {
    panDragRef.current = null;
  };

  const handleConfirm = async () => {
    if (!sourceImageUrl) return;
    setProcessing(true);
    setErrorMsg(null);
    try {
      const croppedUrl = await renderCroppedMasterImage(sourceImageUrl, {
        zoom,
        offsetX,
        offsetY,
        aspect,
        rotation,
      });

      const artwork: PuzzleArtwork = {
        id: isCustomUpload ? `custom-${Date.now()}` : `cropped-${Date.now()}`,
        title: title.trim() || 'Custom Jigsaw',
        artist: isCustomUpload ? 'Your Studio' : 'Custom Crop',
        category: 'Custom',
        imageUrl: croppedUrl,
        description: `Custom ${aspect} cropped jigsaw artwork.`,
        isCustom: true,
        createdAt: Date.now(),
      };
      onConfirmArtwork(artwork, true);
    } catch {
      setErrorMsg('Unable to process this image for cropping. Please try another file.');
    } finally {
      setProcessing(false);
    }
  };

  const aspectCls =
    aspect === '1:1' ? 'aspect-square max-w-[360px]' : aspect === '4:3' ? 'aspect-[4/3] max-w-[420px]' : 'aspect-[3/4] max-w-[300px]';

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-8 pb-24 md:pb-10 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#fbf0dc]">
            Create Your Own Puzzle
          </h1>
          <p className="text-sm text-[#d9bfa9]">
            Upload a personal photo or pick a gallery scene, then crop and frame it.
          </p>
        </div>
        <BrassButton variant="wood" onClick={onBack} className="px-4 py-2 text-xs">
          Back
        </BrassButton>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-[#5c1616] border border-[#f87171]/50 px-4 py-3 flex items-center gap-3 text-sm text-[#fee2e2] shadow-lg">
          <AlertCircle className="w-5 h-5 text-[#fca5a5] shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {!sourceImageUrl ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Upload Dropzone */}
          <WoodPanel theme={woodTheme} className="lg:col-span-7 p-6">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingFile(true);
              }}
              onDragLeave={() => setIsDraggingFile(false)}
              onDrop={handleDropFile}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-4 ${
                isDraggingFile
                  ? 'border-[#f3d38b] bg-[#f3d38b]/10 scale-[1.01]'
                  : 'border-[#d4a853]/40 bg-black/25 hover:border-[#f3d38b]/75'
              }`}
            >
              <div className="w-16 h-16 rounded-2xl metallic-btn-gold flex items-center justify-center shadow-xl">
                <Upload className="w-8 h-8 text-[#230c05]" />
              </div>
              <div className="space-y-1">
                <h2 className="font-display text-xl font-bold text-[#fbf0dc]">
                  Drop Your Image Here
                </h2>
                <p className="text-sm text-[#d9bfa9]">
                  or tap to browse from your device (JPG, JPEG, PNG, WebP • max 20 MB)
                </p>
              </div>
              <BrassButton
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
              >
                <ImagePlus className="w-4 h-4" />
                Choose Image File
              </BrassButton>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFile(file);
                  e.target.value = '';
                }}
              />
            </div>
          </WoodPanel>

          {/* Quick Pick from Built-in Artworks */}
          <WoodPanel theme={woodTheme} className="lg:col-span-5 p-5 space-y-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#fbf0dc]">
                Or Crop a Gallery Scene
              </h2>
              <p className="text-xs text-[#cbb09b]">
                Select any built-in illustration to zoom or re-frame before playing.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {BUILT_IN_PUZZLES.map((art) => (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => handlePickBuiltIn(art)}
                  className="group relative aspect-square rounded-xl overflow-hidden border border-[#d4a853]/30 hover:border-[#f3d38b] cursor-pointer"
                  title={art.title}
                >
                  <img
                    src={art.imageUrl}
                    alt={art.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                </button>
              ))}
            </div>
          </WoodPanel>
        </div>
      ) : (
        /* Interactive Crop & Adjust Studio */
        <WoodPanel theme={woodTheme} className="p-5 sm:p-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Crop Frame */}
            <div className="lg:col-span-7 flex flex-col items-center gap-3">
              <div className="flex items-center gap-2 text-xs text-[#e3c7ab]">
                <Crop className="w-4 h-4 text-[#f3d38b]" />
                <span>Drag image to pan • Use controls to zoom, rotate &amp; frame</span>
              </div>

              <div
                onPointerDown={handleCropPointerDown}
                onPointerMove={handleCropPointerMove}
                onPointerUp={handleCropPointerUp}
                onPointerCancel={handleCropPointerUp}
                className={`relative w-full ${aspectCls} mx-auto rounded-2xl overflow-hidden wood-board-well border-2 border-[#f3d38b]/60 shadow-2xl touch-none select-none cursor-grab active:cursor-grabbing`}
              >
                <img
                  src={sourceImageUrl}
                  alt="Crop preview"
                  draggable={false}
                  style={{
                    transform: `translate(${offsetX * 25}%, ${offsetY * 25}%) scale(${zoom}) rotate(${rotation}deg)`,
                  }}
                  className="w-full h-full object-cover transition-transform duration-75"
                />
                {/* Rule of thirds wooden framing guide */}
                <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3">
                  {Array.from({ length: 9 }).map((_, i) => (
                    <div key={i} className="border border-[#f3d38b]/20" />
                  ))}
                </div>
              </div>
            </div>

            {/* Crop Controls */}
            <div className="lg:col-span-5 space-y-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#f3d38b] mb-1.5">
                  Puzzle Title
                </label>
                <input
                  type="text"
                  value={title}
                  maxLength={48}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-[#d4a853]/30 text-sm text-[#fbf0dc] focus:outline-none focus:border-[#f3d38b]"
                />
              </div>

              <div>
                <span className="block text-xs font-bold uppercase tracking-wider text-[#f3d38b] mb-2">
                  Board Aspect Ratio
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(['1:1', '4:3', '3:4'] as const).map((ratio) => (
                    <button
                      key={ratio}
                      type="button"
                      onClick={() => setAspect(ratio)}
                      className={`py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                        aspect === ratio
                          ? 'metallic-btn-gold text-[#230c05]'
                          : 'bg-black/35 text-[#d9bfa9] border border-[#d4a853]/25 hover:border-[#f3d38b]/50'
                      }`}
                    >
                      {ratio === '1:1' ? '1:1 Square' : ratio === '4:3' ? '4:3 Wide' : '3:4 Tall'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-bold uppercase tracking-wider text-[#f3d38b]">Zoom</span>
                  <span className="font-mono-num text-[#e6d1bc]">{zoom.toFixed(2)}×</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <MetallicIconButton
                    label="Zoom Out"
                    size="sm"
                    onClick={() => setZoom((z) => Math.max(1, +(z - 0.15).toFixed(2)))}
                  >
                    <ZoomOut className="w-4 h-4" />
                  </MetallicIconButton>
                  <input
                    type="range"
                    min={1}
                    max={2.5}
                    step={0.05}
                    value={zoom}
                    onChange={(e) => setZoom(parseFloat(e.target.value))}
                    className="flex-1 accent-[#d4a853]"
                  />
                  <MetallicIconButton
                    label="Zoom In"
                    size="sm"
                    onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.15).toFixed(2)))}
                  >
                    <ZoomIn className="w-4 h-4" />
                  </MetallicIconButton>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <BrassButton
                  variant="wood"
                  onClick={() => setRotation((r) => (((r + 90) % 360) as 0 | 90 | 180 | 270))}
                  className="flex-1 py-2 text-xs"
                >
                  <RotateCw className="w-4 h-4" />
                  Rotate 90°
                </BrassButton>
                <BrassButton
                  variant="wood"
                  onClick={() => {
                    setZoom(1);
                    setOffsetX(0);
                    setOffsetY(0);
                    setRotation(0);
                  }}
                  className="flex-1 py-2 text-xs"
                >
                  Reset Frame
                </BrassButton>
              </div>

              <div className="pt-2 border-t border-[#d4a853]/20 flex flex-col sm:flex-row gap-2.5">
                <BrassButton
                  variant="wood"
                  onClick={() => setSourceImageUrl(null)}
                  className="sm:w-1/3"
                >
                  Change Image
                </BrassButton>
                <BrassButton
                  onClick={handleConfirm}
                  disabled={processing}
                  className="sm:w-2/3 py-3"
                >
                  <Check className="w-4 h-4" />
                  {processing ? 'Preparing Frame...' : 'Confirm & Configure'}
                </BrassButton>
              </div>
            </div>
          </div>
        </WoodPanel>
      )}
    </div>
  );
};
