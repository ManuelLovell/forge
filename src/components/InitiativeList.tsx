import React, { useState, useEffect, useRef, useMemo, useLayoutEffect } from 'react';
import styled, { keyframes } from 'styled-components';
import OBR, { buildText, isImage } from '@owlbear-rodeo/sdk';
import { useSystemData } from '../helpers/useSystemData';
import { useForgeTheme } from '../helpers/ThemeContext';
import { useSceneStore } from '../helpers/BSCache';
import { EXTENSION_ID } from '../helpers/MockData';
import { SettingsConstants, UnitConstants, getPerPlayerSettingKey } from '../interfaces/MetadataKeys';
import { ListLayoutComponent, SystemAttribute } from '../interfaces/SystemResponse';
import { ForgeTheme, rgbaFromHex } from '../helpers/ThemeConstants';
import { useTranslation } from '../i18n/Translation';
import {
  Anchor,
  Aperture,
  Award,
  BatteryCharging,
  Book,
  Calendar,
  Clock,
  CloudLightning,
  Drama,
  Carrot,
  Bone,
  Compass,
  DollarSign,
  Feather,
  Eye,
  Heart,
  Moon,
  Music,
  Shield,
  Star,
  Sun,
  Target,
  Users,
  Dices,
  Wind,
  Zap,
  Sword,
  Swords,
  Axe,
  BowArrow,
  Coins,
  Wand,
  Flower,
  Skull,
  Castle,
  Cross,
  TestTubeDiagonal,
  Squirrel,
  Snowflake,
  Shell,
  Pickaxe,
  HeartPlus,
  HeartCrack,
  Fan,
  ChevronRight,
  ChevronDown,
  BookOpen, ArrowRightCircle, CheckCircle, Circle, FileText,
  ArrowLeft, ArrowRight, OctagonX, Minimize2, Maximize2
} from 'lucide-react';
import { DATA_STORED_IN_ROOM, OwlbearIds } from '../helpers/Constants';
import LOGGER from '../helpers/Logger';
import { HexToRgba } from '../helpers/HexToRGB';
import { ViewportFunctions } from '../helpers/ViewPortUtility';
import { getConfiguredHpBidKeys } from '../helpers/hpAttributeMapping';
import { PopupModal } from './PopupModal';
import { toResolvedDiceNotation } from '../helpers/FormulaParser';
import { buildCompleteValueMaps } from '../helpers/DerivedValueResolution';
import { EffectsManagerModal, useEffectsManager } from './EffectsManager';
import { ElevationSpecialCell, EffectsSpecialCell } from './InitiativeSpecialCells';
import { sendCentralDiceRoll } from '../helpers/DiceRollIntegration';
import { TrackForgeEvent } from '../helpers/forgeMetrics';
import {
  getEffectiveAttributeFormula,
  isRollableFormula,
} from '../helpers/attributeFormula';

const ELEVATION_BADGE_FLAG = `${EXTENSION_ID}/elevation-badge`;
const ELEVATION_BADGE_OWNER = `${EXTENSION_ID}/elevation-badge-owner`;
const ELEVATION_METADATA_KEY = `${EXTENSION_ID}/elevation`;
const MIN_COMPACT_TABLE_WIDTH_PX = 200;
const MIN_COLUMN_HEADER_WIDTH_PX = 40;
const MIN_INITIATIVE_HEADER_WIDTH_PX = 60;
const MIN_NAME_HEADER_WIDTH_PX = 120;
const DIVIDER_COLUMN_WIDTH_PX = 24;

// Internal state model
interface ListColumn {
  id: string;
  type: string;
  name?: string;
  useIcon?: boolean;
  iconType?: string;
  description?: string;
  styles?: {
    bidList?: string[];
    inputType?: 'checkbox' | 'slider';
    dividers?: string[];
    labelIcon?: string;
    labelMode?: 'blank' | 'name' | 'abbr' | 'icon';
    labelName?: string;
    description?: string;
    styleDesign?: 'default' | 'dashed' | 'shadow' | 'zigzag' | 'ridge' | 'pulse';
    specialType?: 'effects' | 'elevation';
  };
}

interface Unit {
  id: string;
  initiative: number;
  name: string;
  groupParentId?: string | null;
  isBoss?: boolean;
  elevation: number;
  attributes: Record<string, unknown>;
  createdUserId?: string;
  ownerNameOutlineColor?: string;
  isInParty: boolean;
  isVisible: boolean;
}

interface ListReferenceEntry {
  id: string;
  name: string;
  description: string;
  inUse?: boolean;
}

interface ListReferenceModalState {
  unitId: string;
  bid: string;
}

type RollableContextMenuState = {
  kind: 'attribute' | 'initiative';
  fieldKey: string;
  unitId: string;
  bid?: string;
  input: HTMLInputElement | null;
};

type ListNotationContextMenuState = {
  notation: string;
  actionName: string;
  tokenName: string;
  senderId: string;
  senderColor: string;
};

interface RoleLike {
  role?: unknown;
}

interface ElevationBadgeImageLike {
  grid: {
    dpi: number;
    offset: {
      x: number;
      y: number;
    };
  };
  image: {
    width: number;
    height: number;
  };
  position: {
    x: number;
    y: number;
  };
}

type RuntimeAttributeLike = SystemAttribute & {
  bid?: string;
  abbr?: string;
  func?: string | null;
  name?: string;
  type?: 'text' | 'numb' | 'list' | 'bool' | 'enum' | 'derived' | 'resource';
  group?: string;
  meta?: SystemAttribute['attr_meta'];
};

const withAlpha = (color: string | undefined, alpha: number): string | undefined => {
  if (!color) return undefined;

  if (color.startsWith('#')) {
    return HexToRgba(color, alpha);
  }

  const rgbaMatch = color.match(/^rgba\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\)$/i);
  if (rgbaMatch) {
    const [, r, g, b] = rgbaMatch;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  const rgbMatch = color.match(/^rgb\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)\)$/i);
  if (rgbMatch) {
    const [, r, g, b] = rgbMatch;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  return color;
};

const getRollableInputTextShadow = (theme: ForgeTheme): string => {
  return `
    0 1px 1px ${rgbaFromHex(theme.BACKGROUND, 0.95)},
    0 0 2px ${rgbaFromHex(theme.BACKGROUND, 0.85)}
  `;
};

const ADVANTAGE_DICE_PATTERN = /(\d+)d(\d+)([kd][hl]\d+|!)?/ig;

const groupRollComplementPulse = keyframes`
  0% {
    opacity: 0;
  }
  50% {
    opacity: 1;
  }
  100% {
    opacity: 0;
  }
`;

// Icon mapping
const iconMap: Record<string, React.ComponentType> = {
  anchor: Anchor,
  aperture: Aperture,
  award: Award,
  'battery-charging': BatteryCharging,
  book: Book,
  calendar: Calendar,
  clock: Clock,
  'cloud-lightning': CloudLightning,
  drama: Drama,
  carrot: Carrot,
  bone: Bone,
  compass: Compass,
  'dollar-sign': DollarSign,
  feather: Feather,
  eye: Eye,
  heart: Heart,
  moon: Moon,
  music: Music,
  shield: Shield,
  star: Star,
  sun: Sun,
  target: Target,
  users: Users,
  wind: Wind,
  zap: Zap,
  sword: Sword,
  swords: Swords,
  axe: Axe,
  'bow-arrow': BowArrow,
  coins: Coins,
  wand: Wand,
  flower: Flower,
  skull: Skull,
  castle: Castle,
  cross: Cross,
  'test-tube-diagonal': TestTubeDiagonal,
  squirrel: Squirrel,
  snowflake: Snowflake,
  shell: Shell,
  pickaxe: Pickaxe,
  'heart-plus': HeartPlus,
  'heart-crack': HeartCrack,
  fan: Fan,
};

// Styled components
const ListContainer = styled.div`
  padding: 2px;
  width: 100%;
`;

const ListTitle = styled.h1<{ theme: ForgeTheme }>`
  color: ${props => props.theme.PRIMARY};
  margin-bottom: 20px;
  font-size: 24px;
  font-weight: 600;
`;

const TableWrapper = styled.div`
  width: 100%;
  height: calc(100vh - 60px);
  overflow-y: auto;
`;

const ControlWrapper = styled.div<{ theme: ForgeTheme; $compactMode?: boolean }>`
  width: 100%;
  height: 55px;
  display: flex;
  align-items: center;
  justify-content: ${props => props.$compactMode ? 'end' : 'center'};
  gap: ${props => props.$compactMode ? '8px' : '16px'};
  position: relative;
  padding: ${props => props.$compactMode ? '4px 8px' : '8px'};
  background-color: ${props => rgbaFromHex(props.theme.BACKGROUND, 0.75)};
  border-top: 2px solid ${props => props.theme.BORDER};
`;

const ControlCenter = styled.div<{ $compactMode?: boolean }>`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${props => props.$compactMode ? '8px' : '16px'};
`;

const ControlButton = styled.button<{ theme: ForgeTheme; disabled?: boolean; $compact?: boolean }>`
  background: ${props => props.disabled ? rgbaFromHex(props.theme.BORDER, 0.3) : rgbaFromHex(props.theme.OFFSET, 0.5)};
  border: 2px solid ${props => props.theme.BORDER};
  border-radius: 6px;
  color: ${props => props.theme.PRIMARY};
  text-shadow: ${props => getRollableInputTextShadow(props.theme)};
  padding: 4px 4px;
  height: 36px;
  width: ${props => props.$compact ? '40px' : '80px'};
  font-size: 14px;
  font-weight: 600;
  font-variant: small-caps;
  cursor: ${props => props.disabled ? 'not-allowed' : 'pointer'};
  transition: all 0.2s ease;
  opacity: ${props => props.disabled ? 0.5 : 1};
  
  &:hover {
    background: ${props => props.disabled ? rgbaFromHex(props.theme.BORDER, 0.3) : props.theme.OFFSET};
  }
  
  &:active {
    transform: ${props => props.disabled ? 'none' : 'scale(0.95)'};
  }

  svg {
    filter: drop-shadow(0 1px 1px ${props => rgbaFromHex(props.theme.BACKGROUND, 0.95)})
      drop-shadow(0 0 2px ${props => rgbaFromHex(props.theme.BACKGROUND, 0.75)});
  }
`;

const ResetButton = styled(ControlButton)`
  position: absolute;
  right: 8px;
  width: 40px;
  height: 36px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;

  svg {
    width: 18px;
    height: 18px;
    filter: drop-shadow(0 1px 1px ${props => rgbaFromHex(props.theme.BACKGROUND, 0.95)})
      drop-shadow(0 0 3px ${props => rgbaFromHex(props.theme.BACKGROUND, 0.8)});
  }
`;

const CompactResizeButton = styled(ControlButton)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 36px;
  padding: 0;

  svg {
    width: 18px;
    height: 18px;
  }
`;

const FullResizeButton = styled(ControlButton) <{ $hasReset: boolean }>`
  position: absolute;
  right: ${props => props.$hasReset ? '52px' : '8px'};
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 36px;
  padding: 0;

  svg {
    width: 18px;
    height: 18px;
  }
`;

const RoundDisplay = styled.div<{ theme: ForgeTheme; $compactMode?: boolean }>`
  color: ${props => props.theme.PRIMARY};
  font-size: ${props => props.$compactMode ? '14px' : '16px'};
  font-weight: 600;
  min-width: ${props => props.$compactMode ? '44px' : '80px'};
  text-align: center;
`;

const Table = styled.table<{ theme: ForgeTheme; $compact?: boolean }>`
  width: ${props => props.$compact ? 'max-content' : '100%'};
  min-width: ${props => props.$compact ? `${MIN_COMPACT_TABLE_WIDTH_PX}px` : '100%'};
  border-collapse: separate;
  border-spacing: 0;
  border-radius: 8px;
  overflow: hidden;
`;

const TableHead = styled.thead<{ theme: ForgeTheme }>`
  background-color: ${props => rgbaFromHex(props.theme.BACKGROUND, 0.5)};
`;

const HeaderRow = styled.tr``;

const HeaderCell = styled.th<{ theme: ForgeTheme; $minWidth?: number; $fixedWidth?: number }>`
  color: ${props => props.theme.OFFSET};
  padding-bottom: 6px;
  text-align: center;
  font-weight: bold;
  font-size: 14px;
  font-variant: small-caps;
  border-bottom: 2px solid ${props => props.theme.BORDER};
  min-width: ${props => props.$fixedWidth ? `${props.$fixedWidth}px` : `${props.$minWidth || 0}px`};
  width: ${props => props.$fixedWidth ? `${props.$fixedWidth}px` : 'auto'};
  max-width: ${props => props.$fixedWidth ? `${props.$fixedWidth}px` : 'none'};
  
  svg {
    width: 20px;
    height: 20px;
    display: inline-block;
  }
`;

const HeaderIconButton = styled.button<{ theme: ForgeTheme; $active?: boolean }>`
  border: 1px solid ${props => rgbaFromHex(props.theme.BORDER, props.$active ? 0.95 : 0.5)};
  background: ${props => props.$active ? rgbaFromHex(props.theme.OFFSET, 0.28) : 'transparent'};
  color: ${props => props.theme.OFFSET};
  border-radius: 6px;
  width: 75%;
  height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.18s ease;

  &:hover {
    border-color: ${props => rgbaFromHex(props.theme.OFFSET, 0.95)};
    background: ${props => rgbaFromHex(props.theme.OFFSET, props.$active ? 0.38 : 0.18)};
  }

  svg {
    width: 18px;
    height: 18px;
  }
`;

const HeaderTooltipBubble = styled.div<{ theme: ForgeTheme; $left: number; $y: number; $placement: 'top' | 'bottom'; $arrowX: number }>`
  position: fixed;
  left: ${props => `${props.$left}px`};
  top: ${props => `${props.$y}px`};
  transform: ${props => props.$placement === 'top'
    ? 'translateY(calc(-100% - 10px))'
    : 'translateY(10px)'};
  pointer-events: none;
  z-index: 99999;
  width: max-content;
  max-width: min(320px, calc(100vw - 16px));
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid ${props => rgbaFromHex(props.theme.BORDER, 0.9)};
  background: ${props => rgbaFromHex(props.theme.BACKGROUND, 0.96)};
  color: ${props => props.theme.PRIMARY};
  font-size: 12px;
  line-height: 1.3;
  text-align: left;
  box-shadow: 0 8px 24px ${props => rgbaFromHex(props.theme.BACKGROUND, 0.65)};
  backdrop-filter: blur(8px);

  &::after {
    content: '';
    position: absolute;
    left: clamp(12px, ${props => `${props.$arrowX}px`}, calc(100% - 12px));
    ${props => props.$placement === 'top' ? 'top: 100%;' : 'bottom: 100%;'}
    transform: translateX(-50%);
    border-left: 6px solid transparent;
    border-right: 6px solid transparent;
    ${props => props.$placement === 'top'
    ? `border-top: 6px solid ${rgbaFromHex(props.theme.BACKGROUND, 0.96)};`
    : `border-bottom: 6px solid ${rgbaFromHex(props.theme.BACKGROUND, 0.96)};`}
  }
`;

const TableBody = styled.tbody``;

const DataRow = styled.tr<{ $isCurrentTurn?: boolean; theme?: ForgeTheme }>`
  ${props => props.$isCurrentTurn && props.theme && `
    background: linear-gradient(to left, ${rgbaFromHex(props.theme.OFFSET, 0.4)} 0%, transparent 100%);
  `}
  cursor: context-menu;
  
  &:hover {
    background-color: rgba(255, 255, 255, 0.05);
  }
  
  &:not(:last-child) td {
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  }
`;

const DataCell = styled.td<{ theme: ForgeTheme }>`
  color: ${props => props.theme.PRIMARY};
  padding: 2px 6px;
  text-align: center;
  font-size: 14px;
`;

const InitiativeCell = styled(DataCell) <{ theme: ForgeTheme }>`
  font-weight: 700;
  font-size: 18px;
  color: ${props => props.theme.OFFSET};
  min-width: 60px;
`;

const RollerCell = styled(DataCell) <{ theme: ForgeTheme }>`
  min-width: 48px;
`;

const RollerButton = styled.button<{ theme: ForgeTheme }>`
  width: 28px;
  height: 28px;
  border-radius: 6px;
  border: 1px solid ${props => props.theme.BORDER};
  background: rgba(0, 0, 0, 0.3);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.1);
    border-color: ${props => props.theme.OFFSET};
  }
`;

const RollerIcon = styled.img`
  width: 18px;
  height: 18px;
  pointer-events: none;
`;

const TurnIcon = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto;
  cursor: pointer;
  transition: all 0.2s ease;
  
  svg {
    width: 24px;
    height: 24px;
  }
`;

const InitiativeInput = styled.input<{ theme: ForgeTheme; $isRollable?: boolean }>`
  background: ${props => props.$isRollable ? rgbaFromHex(props.theme.OFFSET, 0.3) : 'rgba(0, 0, 0, 0.3)'};
  border: 1px solid ${props => props.$isRollable ? rgbaFromHex(props.theme.OFFSET, 0.8) : props.theme.BORDER};
  border-radius: 4px;
  color: ${props => props.theme.PRIMARY};
  text-shadow: ${props => props.$isRollable ? getRollableInputTextShadow(props.theme) : 'none'};
  box-shadow: ${props => props.$isRollable
    ? `inset 0 0 0 1px ${rgbaFromHex(props.theme.BACKGROUND, 0.28)}, 0 0 0 1px ${rgbaFromHex(props.theme.OFFSET, 0.18)}`
    : 'none'};
  padding: 2px 4px;
  font-size: 18px;
  font-weight: 700;
  width: 50px;
  text-align: center;
  backdrop-filter: blur(12px);
  cursor: ${props => props.$isRollable ? 'pointer' : 'text'};
  
  /* Remove spinner controls */
  &::-webkit-outer-spin-button,
  &::-webkit-inner-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }
  -moz-appearance: textfield;
  
  &:focus {
    outline: none;
    border-color: ${props => props.theme.OFFSET};
    box-shadow: ${props => props.$isRollable
    ? `0 0 0 2px ${rgbaFromHex(props.theme.OFFSET, 0.35)}, inset 0 0 0 1px ${rgbaFromHex(props.theme.BACKGROUND, 0.35)}`
    : 'none'};
  }
`;

const InitiativeInputWrap = styled.div`
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
`;

const GroupRollOverlay = styled.div<{ theme: ForgeTheme }>`
  position: absolute;
  inset: 0;
  overflow: hidden;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  background: ${props => rgbaFromHex(props.theme.OFFSET, 0.2)};
  border: 1px solid ${props => rgbaFromHex(props.theme.OFFSET, 0.95)};
  border-radius: 4px;
  box-shadow:
    0 0 0 1px ${props => rgbaFromHex(props.theme.BACKGROUND, 0.65)} inset,
    0 0 10px ${props => rgbaFromHex(props.theme.OFFSET, 0.55)};
`;

const GroupRollBaseLayer = styled.div<{ theme: ForgeTheme }>`
  position: absolute;
  inset: 0;
  background: ${props => rgbaFromHex(props.theme.OFFSET, 0.2)};
  border-radius: inherit;
`;

const GroupRollComplementLayer = styled.div<{ theme: ForgeTheme }>`
  position: absolute;
  inset: 0;
  background: ${props => rgbaFromHex(props.theme.OFFSET, 0.5)};
  border-radius: inherit;
  opacity: 0;
  animation: ${groupRollComplementPulse} 2.8s ease-in-out infinite;

  filter: hue-rotate(180deg) saturate(1.15) brightness(1.08);
`;

const GroupRollIcon = styled.div<{ theme: ForgeTheme }>`
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;

  svg {
    width: 100%;
    height: 100%;
    color: ${props => props.theme.OFFSET};
    filter:
      drop-shadow(0 1px 1px ${props => rgbaFromHex(props.theme.BACKGROUND, 0.95)})
      drop-shadow(0 0 3px ${props => rgbaFromHex(props.theme.BACKGROUND, 0.85)});
  }
`;

const NameCell = styled(DataCell) <{ theme: ForgeTheme; $outlineColor?: string; $isSelected?: boolean; $isDropTarget?: boolean }>`
  text-align: left;
  font-weight: 500;
  min-width: 120px;
  max-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: default;
  white-space: nowrap;
  user-select: none;
  -webkit-user-select: none;
  -moz-user-select: none;
  color: ${props => props.$isSelected ? props.theme.OFFSET : props.theme.PRIMARY};
  background: ${props => props.$isDropTarget ? rgbaFromHex(props.theme.OFFSET, 0.2) : 'transparent'};
  outline: ${props => props.$isDropTarget ? `1px dashed ${rgbaFromHex(props.theme.OFFSET, 0.9)}` : 'none'};
  outline-offset: -2px;
  text-shadow: ${props =>
    props.$outlineColor
      ? `
        1px 1px 2px black,
        2px 2px 2px ${props.$outlineColor},
        4px 4px 4px ${props.$outlineColor}
      `
      : 'none'};
`;

const NameCellContent = styled.div<{ $depth: number }>`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding-left: ${props => `${props.$depth * 12}px`};
`;

const ParentChevronButton = styled.button<{ theme: ForgeTheme }>`
  border: none;
  background: transparent;
  color: ${props => rgbaFromHex(props.theme.OFFSET, 0.9)};
  padding: 0;
  width: 14px;
  height: 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;

  svg {
    width: 12px;
    height: 12px;
  }
`;

const NestedInitiativeMarker = styled.span<{ theme: ForgeTheme; $depth: number }>`
  color: ${props => rgbaFromHex(props.theme.OFFSET, 0.9)};
  font-weight: 700;
  letter-spacing: 0.4px;
  display: inline-block;
  padding-left: ${props => `${Math.max(0, props.$depth - 1) * 10}px`};
`;

const ValueInput = styled.input<{ $small?: boolean; $isRollable?: boolean; theme: ForgeTheme }>`
  background: ${props => props.$isRollable ? rgbaFromHex(props.theme.OFFSET, 0.3) : 'rgba(0, 0, 0, 0.4)'};
  border: 1px solid ${props => props.$isRollable ? rgbaFromHex(props.theme.OFFSET, 0.8) : props.theme.BORDER};
  border-radius: 4px;
  color: ${props => props.theme.PRIMARY};
  text-shadow: ${props => props.$isRollable ? getRollableInputTextShadow(props.theme) : 'none'};
  box-shadow: ${props => props.$isRollable
    ? `inset 0 0 0 1px ${rgbaFromHex(props.theme.BACKGROUND, 0.28)}, 0 0 0 1px ${rgbaFromHex(props.theme.OFFSET, 0.18)}`
    : 'none'};
  padding: 2px 4px;
  font-size: ${props => props.$small ? '12px' : '14px'};
  width: ${props => props.$small ? '40px' : '60px'};
  text-align: center;
  backdrop-filter: blur(12px);
  cursor: ${props => props.$isRollable ? 'pointer' : 'text'};
  
  /* Remove spinner controls */
  &::-webkit-outer-spin-button,
  &::-webkit-inner-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }
  -moz-appearance: textfield;
  
  &:focus {
    outline: none;
    border-color: ${props => props.theme.OFFSET};
    box-shadow: ${props => props.$isRollable
    ? `0 0 0 2px ${rgbaFromHex(props.theme.OFFSET, 0.35)}, inset 0 0 0 1px ${rgbaFromHex(props.theme.BACKGROUND, 0.35)}`
    : 'none'};
  }
`;

const EnumSelect = styled.select<{ theme: ForgeTheme }>`
  background: rgba(0, 0, 0, 0.4);
  border: 1px solid ${props => props.theme.BORDER};
  border-radius: 4px;
  color: ${props => props.theme.PRIMARY};
  padding: 2px 4px;
  font-size: 13px;
  min-width: 72px;
  max-width: 140px;
  text-align: center;
  text-align-last: center;
  backdrop-filter: blur(12px);

  &:focus {
    outline: none;
    border-color: ${props => props.theme.OFFSET};
  }

  &:disabled {
    cursor: default;
    opacity: 0.75;
  }
`;

const Divider = styled.span<{ theme: ForgeTheme }>`
  margin: 0 2px;
  color: ${props => props.theme.OFFSET};
  font-weight: 500;
`;

const ValueContainer = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
`;

const ActionButton = styled.button<{ theme: ForgeTheme; $active?: boolean }>`
  background: ${props => props.$active ? rgbaFromHex(props.theme.OFFSET, 0.65) : 'rgba(0, 0, 0, 0.3)'};
  border: 1px solid ${props => props.theme.BORDER};
  border-radius: 4px;
  color: ${props => props.$active ? props.theme.PRIMARY : props.theme.OFFSET};
  padding: 6px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  
  &:hover {
    background: rgba(255, 255, 255, 0.1);
    border-color: ${props => props.theme.OFFSET};
  }
  
  svg {
    width: 18px;
    height: 18px;
  }
`;

const CheckboxInput = styled.input<{ theme: ForgeTheme }>`
  width: 20px;
  height: 20px;
  border-radius: 4px;
  border: 1px solid ${props => props.theme.BORDER};
  cursor: pointer;
  margin: 0 2px;
  background: ${props => rgbaFromHex(props.theme.BACKGROUND, 0.55)};
  appearance: none;
  -webkit-appearance: none;
  -moz-appearance: none;
  display: inline-block;
  background-image: none;

  &:checked {
    background-color: ${props => props.theme.PRIMARY};
    border-color: ${props => props.theme.BORDER};
    background-image: none !important;
    background-size: initial;
    background-position: initial;
    background-repeat: no-repeat;
  }

  &:focus {
    outline: none;
    box-shadow: ${props => `0 0 0 2px ${rgbaFromHex(props.theme.PRIMARY, 0.6)}`};
  }

  &:disabled {
    cursor: default;
    opacity: 0.75;
  }
`;

const DerivedReadOnlyLabel = styled.span<{ theme: ForgeTheme; $isRollable?: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 28px;
  min-width: 54px;
  border-radius: 6px;
  border: 1px solid ${props => props.$isRollable ? rgbaFromHex(props.theme.OFFSET, 0.8) : props.theme.BORDER};
  background: ${props => props.$isRollable
    ? rgbaFromHex(props.theme.OFFSET, 0.5)
    : rgbaFromHex(props.theme.PRIMARY, 0.75)};
  color: ${props => props.$isRollable ? props.theme.PRIMARY : rgbaFromHex(props.theme.OFFSET, 0.96)};
  box-shadow: ${props => props.$isRollable
    ? `inset 0 0 0 1px ${rgbaFromHex(props.theme.BACKGROUND, 0.28)}, 0 0 0 1px ${rgbaFromHex(props.theme.OFFSET, 0.18)}`
    : `0 4px 14px ${rgbaFromHex(props.theme.BACKGROUND, 0.65)}`};
  text-shadow: ${props => props.$isRollable
    ? `0 1px 1px ${rgbaFromHex(props.theme.BACKGROUND, 0.95)}, 0 0 2px ${rgbaFromHex(props.theme.BACKGROUND, 0.85)}`
    : `1px 1px 0 ${rgbaFromHex(props.theme.BACKGROUND, 0.95)}`};
  padding: 4px 8px;
  font-size: 13px;
  font-weight: 700;
  font-style: italic;
  text-align: center;
  cursor: pointer;
`;

const PipContainer = styled.div`
  display: flex;
  flex-wrap: wrap;
  width: 62px;
  gap: 3px;
  align-items: center;
  justify-content: center;
  margin: 0 auto;
`;

const Pip = styled.button<{ $filled: boolean; theme: ForgeTheme }>`
  width: 10px;
  height: 10px;
  min-width: 10px;
  min-height: 10px;
  border-radius: 50%;
  border: 1px solid ${props => props.theme.BORDER};
  background: ${props => props.$filled ? props.theme.PRIMARY : 'transparent'};
  padding: 0;
  cursor: pointer;
  flex-shrink: 0;

  &:disabled {
    cursor: default;
    opacity: 0.6;
  }
`;

const SliderToggleInput = styled.button<{ theme: ForgeTheme; $active: boolean }>`
  width: 24px;
  height: 24px;
  min-width: 24px;
  min-height: 24px;
  max-width: 24px;
  max-height: 24px;
  flex: 0 0 24px;
  border-radius: 6px;
  background: ${props => props.theme.BACKGROUND};
  border: 1px solid ${props => props.theme.BORDER};
  box-sizing: border-box;
  padding: 0;
  appearance: none;
  -webkit-appearance: none;
  position: relative;
  cursor: pointer;

  &:disabled {
    cursor: default;
    opacity: 0.75;
  }
`;

const SliderToggleBar = styled.div<{ theme: ForgeTheme; $active: boolean }>`
  position: absolute;
  left: 0;
  width: 100%;
  height: 16px;
  box-sizing: border-box;
  border-radius: 6px;
  background: ${props => props.theme.PRIMARY};
  border: 1px solid ${props => props.theme.BORDER};
  top: 0;
  transform: translateY(${props => props.$active ? '-1px' : '6px'});
  transition: transform 200ms;
`;

const DividerCell = styled(DataCell) <{ theme: ForgeTheme }>`
  width: 24px;
  min-width: 24px;
  max-width: 24px;
  padding: 0;
  position: relative;
`;

const DividerPreview = styled.div`
  position: absolute;
  inset: 0;
  min-height: 40px;
  display: flex;
  align-items: stretch;
  justify-content: center;
  padding: 0 10px;
`;

const DividerLine = styled.div<{ theme: ForgeTheme; $style?: string }>`
  flex: 1;
  height: 100%;

  ${props => {
    switch (props.$style) {
      case 'dash':
      case 'dashed':
        return `
          width: 0;
          border-left: 2px dashed ${props.theme.BORDER};
        `;
      case 'shadow':
        return `
          width: 6px;
          background: linear-gradient(
            to right,
            transparent,
            ${rgbaFromHex(props.theme.BORDER, 0.2)},
            transparent
          );
        `;
      case 'ridge':
        return `
          width: 2px;
          background: ${props.theme.BORDER};
          box-shadow: inset 1px 0 0 ${props.theme.BORDER}, -1px 0 0 #000;
        `;
      case 'pulse':
        return `
          width: 3px;
          background: ${props.theme.BORDER};
          animation: divider-flicker 1.2s infinite alternate;

          @keyframes divider-flicker {
            from { opacity: 0.3; }
            to { opacity: 1; }
          }
        `;
      default:
        return `
          width: 2px;
          background: linear-gradient(
            to right,
            transparent,
            ${props.theme.BORDER},
            transparent
          );
        `;
    }
  }}
`;

const ZigzagDividerWrap = styled.div`
  flex: 1;
  height: 100%;
  padding: 0 8px;
  margin: 0 -10px;
  display: flex;
  align-items: stretch;
  justify-content: center;
`;

const ZigzagDividerLine = styled.div<{ theme: ForgeTheme }>`
  width: 6px;
  flex: 1;
  height: 100%;
  background-repeat: repeat-y;
  background-position: center;
  background-size: 6px 16px;
  background-image: ${props => {
    const strokeColor = encodeURIComponent(props.theme.BORDER);
    return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='6' height='16' viewBox='0 0 6 16' preserveAspectRatio='none'%3E%3Cpolyline points='3,0 0,4 6,8 0,12 3,16' fill='none' stroke='${strokeColor}' stroke-width='1.2'/%3E%3C/svg%3E")`;
  }};
`;

const OwnerPickerList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 280px;
  overflow-y: auto;
`;

const OwnerPickerButton = styled.button<{ theme: ForgeTheme; $isCurrent?: boolean }>`
  width: 100%;
  text-align: left;
  background: ${props => props.$isCurrent ? rgbaFromHex(props.theme.OFFSET, 0.45) : rgbaFromHex(props.theme.BACKGROUND, 0.35)};
  border: 1px solid ${props => props.theme.BORDER};
  border-radius: 6px;
  color: ${props => props.theme.PRIMARY};
  padding: 8px 10px;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: ${props => rgbaFromHex(props.theme.OFFSET, 0.55)};
  }
`;

const RollActionRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
`;

const RollActionButton = styled(OwnerPickerButton)<{ theme: ForgeTheme }>`
  flex: 0 0 50%;
  min-width: 0;
`;

const PrivateToggleRow = styled.div<{ theme: ForgeTheme }>`
  flex: 1 1 50%;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 2px;
  padding: 10px 8px;
  border: 1px solid ${props => props.theme.BORDER};
  border-radius: 6px;
  background: ${props => rgbaFromHex(props.theme.BACKGROUND, 0.35)};
  box-sizing: border-box;
`;

const PrivateToggleLabel = styled.span<{ theme: ForgeTheme }>`
  color: ${props => props.theme.PRIMARY};
  font-size: 13px;
  font-weight: 600;
`;

const PrivateToggleSwitch = styled.button<{ theme: ForgeTheme; $isOn: boolean }>`
  width: 32px;
  height: 18px;
  border-radius: 999px;
  border: 2px solid ${props => props.theme.BORDER};
  background: ${props => props.$isOn ? rgbaFromHex(props.theme.OFFSET, 0.8) : rgbaFromHex(props.theme.BORDER, 0.3)};
  position: relative;
  padding: 2px;
  cursor: pointer;
  transition: background-color 0.2s ease;

  &:focus {
    outline: none;
    box-shadow: 0 0 0 3px ${props => rgbaFromHex(props.theme.OFFSET, 0.3)};
  }

  &::after {
    content: '';
    display: block;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: ${props => props.theme.PRIMARY};
    transform: ${props => (props.$isOn ? 'translateX(14px)' : 'translateX(0)')};
    transition: transform 0.2s ease;
  }
`;

const OwnerPickerHint = styled.p<{ theme: ForgeTheme }>`
  color: ${props => rgbaFromHex(props.theme.PRIMARY, 0.8)};
  margin: 0 0 12px 0;
  font-size: 13px;
`;

const OwnerPickerError = styled.p<{ theme: ForgeTheme }>`
  color: #ff6b6b;
  margin: 10px 0 0 0;
  font-size: 13px;
`;

const OwnerModalSeparator = styled.div<{ theme: ForgeTheme }>`
  height: 1px;
  margin: 12px 0;
  background: ${props => rgbaFromHex(props.theme.BORDER, 0.7)};
`;

const BossModeSection = styled.div<{ theme: ForgeTheme }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px;
  margin-bottom: 10px;
  border: 1px solid ${props => props.theme.BORDER};
  border-radius: 6px;
  background: ${props => rgbaFromHex(props.theme.BACKGROUND, 0.35)};
`;

const BossModeLabel = styled.div<{ theme: ForgeTheme }>`
  color: ${props => props.theme.PRIMARY};
  font-size: 13px;
  font-weight: 600;
`;

const BossModeHint = styled.div<{ theme: ForgeTheme }>`
  color: ${props => rgbaFromHex(props.theme.PRIMARY, 0.75)};
  font-size: 11px;
`;

const BossModeToggleWrap = styled.div`
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
`;

const BossModeToggle = styled.button<{ theme: ForgeTheme; $active?: boolean }>`
  width: 50px;
  height: 28px;
  padding: 0;
  position: relative;
  border: 1px solid ${props => props.theme.BORDER};
  border-radius: 999px;
  background: ${props => props.$active
    ? rgbaFromHex(props.theme.OFFSET, 0.55)
    : rgbaFromHex(props.theme.BACKGROUND, 0.45)};
  cursor: pointer;
  transition: all 0.2s ease;

  &::after {
    content: '';
    position: absolute;
    top: 3px;
    left: ${props => props.$active ? '25px' : '3px'};
    width: 20px;
    height: 20px;
    border-radius: 50%;
    border: 1px solid ${props => props.theme.BORDER};
    background: ${props => props.theme.PRIMARY};
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
    transition: left 0.2s ease;
  }

  &:hover {
    background: ${props => props.$active
    ? rgbaFromHex(props.theme.OFFSET, 0.7)
    : rgbaFromHex(props.theme.OFFSET, 0.45)};
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }
`;

const ListReferenceSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const ListReferenceHint = styled.p<{ theme: ForgeTheme }>`
  color: ${props => rgbaFromHex(props.theme.PRIMARY, 0.78)};
  margin: 0;
  font-size: 12px;
`;

const ListReferenceItems = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 320px;
  overflow-y: auto;
`;

const ListReferenceItem = styled.div<{ theme: ForgeTheme }>`
  background: ${props => rgbaFromHex(props.theme.BACKGROUND, 0.35)};
  border: 1px solid ${props => props.theme.BORDER};
  border-radius: 6px;
  padding: 8px;
`;

const ListReferenceTitleRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
`;

const ListReferenceUseCheckbox = styled.input`
  width: 20px;
  height: 20px;
  border-radius: 4px;
  border: 1px solid #4b5563;
  background: rgba(0, 0, 0, 0.2);
  accent-color: #ffffff;
  margin: 0;
  pointer-events: none;
`;

const ListReferenceName = styled.div<{ theme: ForgeTheme }>`
  color: ${props => props.theme.PRIMARY};
  font-size: 13px;
  font-style: italic;
  font-weight: 700;
  line-height: 1.2;
`;

const ListReferenceDescription = styled.div<{ theme: ForgeTheme }>`
  color: ${props => rgbaFromHex(props.theme.PRIMARY, 0.85)};
  font-size: 12px;
  font-style: italic;
  line-height: 1.25;
  white-space: pre-wrap;
`;

const ListReferenceInlineNotationRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 6px;
`;

const ListReferenceInlineNotationButton = styled.button<{ theme: ForgeTheme }>`
  border: 1px solid ${props => rgbaFromHex(props.theme.OFFSET, 0.7)};
  border-radius: 999px;
  background: ${props => rgbaFromHex(props.theme.OFFSET, 0.35)};
  color: ${props => props.theme.PRIMARY};
  font-size: 11px;
  padding: 2px 8px;
  cursor: pointer;

  &:hover {
    background: ${props => rgbaFromHex(props.theme.OFFSET, 0.55)};
  }
`;

const ListReferenceEmpty = styled.p<{ theme: ForgeTheme }>`
  color: ${props => rgbaFromHex(props.theme.PRIMARY, 0.75)};
  margin: 0;
  font-size: 13px;
`;

const ObscuredCellMask = styled.div<{ theme: ForgeTheme }>`
  width: 100%;
  min-height: 24px;
  border-radius: 4px;
  border: 1px solid ${props => rgbaFromHex(props.theme.BORDER, 0.8)};
  background: ${props => rgbaFromHex(props.theme.BACKGROUND, 0.55)};
`;

const ObscuredValueInputMask = styled.div<{ theme: ForgeTheme; $small?: boolean }>`
  width: ${props => props.$small ? '40px' : '60px'};
  min-width: ${props => props.$small ? '40px' : '60px'};
  height: 24px;
  border-radius: 4px;
  border: 1px solid ${props => rgbaFromHex(props.theme.BORDER, 0.8)};
  background: ${props => rgbaFromHex(props.theme.BACKGROUND, 0.55)};
`;

// Deserialization function
const deserializeListLayout = (
  layout: ListLayoutComponent[],
  showCardColumn: boolean,
  t: ReturnType<typeof useTranslation>['t']
): ListColumn[] => {
  const defaultColumns: ListColumn[] = [
    { id: crypto.randomUUID(), type: 'initiative', description: t('initiative.defaultInitiativeDescription') },
    { id: crypto.randomUUID(), type: 'name', description: t('initiative.defaultNameDescription') }
  ];

  const cardColumn: ListColumn[] = showCardColumn
    ? [{ id: 'card-column', type: 'card-column' }]
    : [];

  if (!layout || layout.length === 0) {
    return [...defaultColumns, ...cardColumn];
  }

  // Sort by col property
  const sorted = [...layout].sort((a, b) => a.col - b.col);

  // Map to internal structure
  const additionalColumns = sorted.map(col => ({
    id: col.id,
    type: col.type,
    name: col.styles?.labelName,
    useIcon: col.styles?.labelMode === 'icon',
    iconType: col.styles?.labelIcon,
    description: col.styles?.description,
    styles: col.styles,
  }));

  return [...defaultColumns, ...additionalColumns, ...cardColumn];
};

export const InitiativeList: React.FC = () => {
  const { t } = useTranslation();
  const { theme } = useForgeTheme();
  const { listLayout, attributes, isLoading } = useSystemData();
  const roomMetadata = useSceneStore((state) => state.roomMetadata);
  const sceneMetadata = useSceneStore((state) => state.sceneMetadata);
  const items = useSceneStore((state) => state.items);
  const partyData = useSceneStore((state) => state.partyData);
  const playerData = useSceneStore((state) => state.playerData);
  const gridDpi = useSceneStore((state) => state.gridDpi);
  const currentRollVisibility = useSceneStore((state) => state.currentRollVisibility);
  const setCurrentRollVisibility = useSceneStore((state) => state.setCurrentRollVisibility);
  const setItems = useSceneStore((state) => state.setItems);
  const [units, setUnits] = useState<Unit[]>([]);
  const [listColumns, setListColumns] = useState<ListColumn[]>([]);
  const [currentTurnId, setCurrentTurnId] = useState<string | null>(null);
  const [currentRound, setCurrentRound] = useState<number>(1);
  const [completedUnits, setCompletedUnits] = useState<Set<string>>(new Set());
  const [ownerModalUnitId, setOwnerModalUnitId] = useState<string | null>(null);
  const [ownerModalError, setOwnerModalError] = useState<string | null>(null);
  const [isAssigningOwner, setIsAssigningOwner] = useState(false);
  const [isUpdatingBossMode, setIsUpdatingBossMode] = useState(false);
  const [isRemovingUnit, setIsRemovingUnit] = useState(false);
  const [isRemovingFromGroup, setIsRemovingFromGroup] = useState(false);
  const [isUngroupingChildren, setIsUngroupingChildren] = useState(false);
  const [initiativeDrafts, setInitiativeDrafts] = useState<Record<string, string>>({});
  const [elevationDrafts, setElevationDrafts] = useState<Record<string, string>>({});
  const [valueDrafts, setValueDrafts] = useState<Record<string, string>>({});
  const [listReferenceModal, setListReferenceModal] = useState<ListReferenceModalState | null>(null);
  const [rollableEditMode, setRollableEditMode] = useState<Record<string, boolean>>({});
  const [rollableContextMenu, setRollableContextMenu] = useState<RollableContextMenuState | null>(null);
  const [listNotationContextMenu, setListNotationContextMenu] = useState<ListNotationContextMenuState | null>(null);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [isListCompact, setIsListCompact] = useState(false);
  const [isCompactControlLayout, setIsCompactControlLayout] = useState(() => window.innerWidth < 400);
  const [isGroupRollMode, setIsGroupRollMode] = useState(false);
  const [groupRollSelectedIds, setGroupRollSelectedIds] = useState<Set<string>>(new Set());
  const [draggingUnitId, setDraggingUnitId] = useState<string | null>(null);
  const [dropTargetUnitId, setDropTargetUnitId] = useState<string | null>(null);
  const [collapsedParentIds, setCollapsedParentIds] = useState<Set<string>>(new Set());
  const [headerTooltip, setHeaderTooltip] = useState<{ text: string; anchorX: number; left: number; y: number; placement: 'top' | 'bottom'; arrowX: number } | null>(null);
  const headerTooltipRef = useRef<HTMLDivElement | null>(null);
  const longPressTimersRef = useRef<Record<string, number>>({});
  const suppressNextClickRef = useRef<Record<string, boolean>>({});
  const tableRef = useRef<HTMLTableElement>(null);
  const LONG_PRESS_MS = 500;

  useEffect(() => {
    const onResize = () => {
      setIsCompactControlLayout(window.innerWidth < 400);
    };

    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
    };
  }, []);

  useEffect(() => {
    setGroupRollSelectedIds((previous) => {
      if (previous.size === 0) {
        return previous;
      }

      const liveIds = new Set(units.map((unit) => unit.id));
      let changed = false;
      const filtered = new Set<string>();
      previous.forEach((unitId) => {
        if (liveIds.has(unitId)) {
          filtered.add(unitId);
        } else {
          changed = true;
        }
      });

      if (!changed) {
        return previous;
      }

      return filtered;
    });
  }, [units]);

  const selectedTokenIds = useMemo(() => {
    const selection = Array.isArray(playerData?.selection) ? playerData.selection : [];
    return new Set(selection);
  }, [playerData?.selection]);

  // Control for setting the data to Room or to Scene
  const storageContainer = DATA_STORED_IN_ROOM ? roomMetadata : sceneMetadata;
  const enableDicePlus = (storageContainer[OwlbearIds.EXTENSIONID + '/enabdice'] as boolean) === true;

  // Get settings
  const reverseInitiative = storageContainer[SettingsConstants.REVERSE_INITIATIVE] as boolean || false;
  const popcornInitiative = storageContainer[SettingsConstants.POPCORN_INITIATIVE] as boolean || false;
  const showCardColumn = storageContainer[SettingsConstants.SHOW_CARD_ACCESS] as boolean || false;
  const showNonPartyUnits = storageContainer[SettingsConstants.SHOW_NON_PARTY_UNITS] as boolean || false;
  const showListHpNumbersRaw = storageContainer[SettingsConstants.SHOW_LIST_HP_NUMBERS];
  const showListHpNumbers = typeof showListHpNumbersRaw === 'boolean' ? showListHpNumbersRaw : true;
  const diceRange = (storageContainer[SettingsConstants.DICE_RANGE] as string | undefined) || '';
  const initiativeModifierBid = (storageContainer[SettingsConstants.INITIATIVE_MODIFIER_BID] as string | undefined) || '';
  const initiativeModifierExprRaw = (storageContainer[SettingsConstants.INITIATIVE_MODIFIER_EXPR] as string | undefined) || '@STAT';
  const initiativeModifierExpr = initiativeModifierExprRaw.trim().length > 0 ? initiativeModifierExprRaw : '@STAT';
  const showOwnerOnlyEdit = storageContainer[SettingsConstants.SHOW_OWNER_ONLY_EDIT] as boolean || false;
  const isCurrentUserGm = String((playerData as RoleLike | null | undefined)?.role || '').toUpperCase() === 'GM';
  const currentPlayerId = playerData?.id || '';
  const listCompactSettingKey = getPerPlayerSettingKey(SettingsConstants.INITIATIVE_LIST_COMPACT, currentPlayerId);

  useEffect(() => {
    if (!popcornInitiative) {
      return;
    }

    setIsGroupRollMode(false);
    setGroupRollSelectedIds(new Set());
  }, [popcornInitiative]);

  useEffect(() => {
    const perPlayerValue = storageContainer[listCompactSettingKey];
    const fallbackValue = storageContainer[SettingsConstants.INITIATIVE_LIST_COMPACT];
    const resolved = typeof perPlayerValue === 'boolean'
      ? perPlayerValue
      : (typeof fallbackValue === 'boolean' ? fallbackValue : false);
    setIsListCompact(resolved);
  }, [storageContainer, listCompactSettingKey]);

  const handleToggleListSize = async () => {
    const nextMode = !isListCompact;
    setIsListCompact(nextMode);

    try {
      if (DATA_STORED_IN_ROOM) {
        await OBR.room.setMetadata({
          [listCompactSettingKey]: nextMode,
        });
      } else {
        await OBR.scene.setMetadata({
          [listCompactSettingKey]: nextMode,
        });
      }
    } catch (error) {
      LOGGER.error('Failed to persist initiative list compact mode', error);
      setIsListCompact(!nextMode);
    }
  };

  const sendNotationRoll = async ({
    notation,
    actionName,
    tokenName,
    senderId,
    senderColor,
    rollVisibility = currentRollVisibility,
  }: {
    notation: string;
    actionName: string;
    tokenName: string;
    senderId: string;
    senderColor: string;
    rollVisibility?: 'ALL' | 'SELF';
  }) => {
    try {
      await sendCentralDiceRoll({
        notation,
        actionName,
        senderName: tokenName,
        senderId,
        senderColor,
        rollVisibility,
      }, storageContainer);
    } catch (error) {
      LOGGER.error('Failed to send dice roll from InitiativeList', notation, error);
      LOGGER.log(notation);
    }
  };

  const parseListReferenceEntries = (raw: unknown): ListReferenceEntry[] => {
    let source: unknown = raw;

    if (typeof source === 'string') {
      try {
        source = JSON.parse(source);
      } catch {
        return [];
      }
    }

    if (!Array.isArray(source)) {
      return [];
    }

    return source.map((entry, index) => {
      const value = entry && typeof entry === 'object' ? entry as Record<string, unknown> : {};
      const rawInUse = value.inUse;
      const parsedInUse = typeof rawInUse === 'boolean'
        ? rawInUse
        : (typeof rawInUse === 'string'
          ? ['true', '1', 'yes'].includes(rawInUse.trim().toLowerCase())
          : (typeof rawInUse === 'number' ? rawInUse === 1 : undefined));

      return {
        id: typeof value.id === 'string' && value.id ? value.id : `entry-${index}`,
        name: typeof value.name === 'string' ? value.name : '',
        description: typeof value.description === 'string' ? value.description : '',
        ...(parsedInUse !== undefined ? { inUse: parsedInUse } : {}),
      };
    });
  };


  // Transform items from cache into Unit format
  useEffect(() => {
    const transformedUnits: Unit[] = items
      .filter(item => {
        // Only include items that are added to the list
        return item.metadata?.[UnitConstants.ON_LIST] === true;
      })
      .map(item => {
        const initiativeRaw = item.metadata?.[UnitConstants.INITIATIVE];
        const initiativeParsed = Number(initiativeRaw);
        const initiative = Number.isFinite(initiativeParsed) ? initiativeParsed : 0;
        const groupParentRaw = item.metadata?.[UnitConstants.GROUP_PARENT];
        const groupParentId = typeof groupParentRaw === 'string' && groupParentRaw.trim().length > 0
          ? groupParentRaw.trim()
          : null;
        const name = item.metadata[UnitConstants.UNIT_NAME] as string || item.name || 'Unknown';
        const isBoss = item.metadata?.[UnitConstants.BOSS_MODE] === true;
        const elevation = item.metadata?.[ELEVATION_METADATA_KEY] as number || 0;
        const owner = partyData.find((player) => player.id === item.createdUserId)
          || (playerData?.id === item.createdUserId ? playerData : undefined);
        const ownerRole = String((owner as RoleLike | null | undefined)?.role || '').toUpperCase();
        const isGmOwner = ownerRole === 'GM';
        const resolvedOwnerColor = owner?.color || (playerData?.id === item.createdUserId ? playerData?.color : undefined);
        const ownerNameOutlineColor = isGmOwner ? undefined : withAlpha(resolvedOwnerColor, 1.0);

        // Extract attributes using BIDs
        const attributes: Record<string, unknown> = {};
        Object.keys(item.metadata || {}).forEach(key => {
          // Only include keys that start with our extension ID
          if (key.startsWith(EXTENSION_ID)) {
            // Store with the full key (including extension ID prefix)
            attributes[key] = item.metadata?.[key];
          }
        });

        return {
          id: item.id,
          initiative,
          name,
          groupParentId,
          isBoss,
          elevation,
          attributes,
          createdUserId: item.createdUserId,
          ownerNameOutlineColor,
          isInParty: item.metadata?.[UnitConstants.IN_PARTY] === true,
          isVisible: item.visible !== false,
        };
      });

    setUnits(transformedUnits);
  }, [items, partyData, playerData]);

  // Sort units by initiative and then alphabetically by name (only in normal mode)
  const sortedUnits = useMemo(() => {
    if (popcornInitiative) {
      // In popcorn mode, just sort alphabetically by name
      return [...units].sort((a, b) => a.name.localeCompare(b.name));
    }

    return [...units].sort((a, b) => {
      // First, sort by initiative
      if (a.initiative !== b.initiative) {
        // If reverse initiative is on, sort ascending (lowest first)
        // Otherwise, sort descending (highest first)
        return reverseInitiative
          ? a.initiative - b.initiative
          : b.initiative - a.initiative;
      }
      // If initiative is the same, sort alphabetically by name
      return a.name.localeCompare(b.name);
    });
  }, [units, reverseInitiative, popcornInitiative]);

  const effectiveGroupParentById = useMemo(() => {
    const unitIds = new Set(sortedUnits.map((unit) => unit.id));
    const rawParentById = new Map<string, string | null>();

    sortedUnits.forEach((unit) => {
      const parentId = unit.groupParentId;
      if (!parentId || parentId === unit.id || !unitIds.has(parentId)) {
        rawParentById.set(unit.id, null);
        return;
      }

      rawParentById.set(unit.id, parentId);
    });

    const resolved = new Map<string, string | null>();

    sortedUnits.forEach((unit) => {
      const directParent = rawParentById.get(unit.id) || null;
      if (!directParent) {
        resolved.set(unit.id, null);
        return;
      }

      const seen = new Set<string>([unit.id]);
      let cursor: string | null = directParent;
      let isCycle = false;

      while (cursor) {
        if (seen.has(cursor)) {
          isCycle = true;
          break;
        }
        seen.add(cursor);
        cursor = rawParentById.get(cursor) || null;
      }

      resolved.set(unit.id, isCycle ? null : directParent);
    });

    return resolved;
  }, [sortedUnits]);

  const groupChildrenByParentId = useMemo(() => {
    const map = new Map<string, Unit[]>();

    sortedUnits.forEach((unit) => {
      const parentId = effectiveGroupParentById.get(unit.id) || null;
      if (!parentId) {
        return;
      }

      const children = map.get(parentId) || [];
      children.push(unit);
      map.set(parentId, children);
    });

    return map;
  }, [sortedUnits, effectiveGroupParentById]);

  const rootTurnUnits = useMemo(() => {
    return sortedUnits.filter((unit) => !effectiveGroupParentById.get(unit.id));
  }, [sortedUnits, effectiveGroupParentById]);

  const nestedUnitIds = useMemo(() => {
    const ids = new Set<string>();
    effectiveGroupParentById.forEach((parentId, unitId) => {
      if (parentId) {
        ids.add(unitId);
      }
    });
    return ids;
  }, [effectiveGroupParentById]);

  const nestedDepthByUnitId = useMemo(() => {
    const depthMap = new Map<string, number>();

    const visitChildren = (parentId: string, depth: number) => {
      const children = groupChildrenByParentId.get(parentId) || [];
      children.forEach((child) => {
        depthMap.set(child.id, depth);
        visitChildren(child.id, depth + 1);
      });
    };

    rootTurnUnits.forEach((unit) => {
      visitChildren(unit.id, 1);
    });

    return depthMap;
  }, [groupChildrenByParentId, rootTurnUnits]);

  const groupedUnits = useMemo(() => {
    const ordered: Unit[] = [];

    const appendWithChildren = (unit: Unit) => {
      ordered.push(unit);
      if (collapsedParentIds.has(unit.id)) {
        return;
      }

      const children = groupChildrenByParentId.get(unit.id) || [];
      children.forEach((child) => appendWithChildren(child));
    };

    rootTurnUnits.forEach((unit) => appendWithChildren(unit));

    return ordered;
  }, [groupChildrenByParentId, rootTurnUnits, collapsedParentIds]);

  useEffect(() => {
    setCollapsedParentIds((previous) => {
      if (previous.size === 0) {
        return previous;
      }

      const validParentIds = new Set<string>();
      groupChildrenByParentId.forEach((children, parentId) => {
        if (children.length > 0) {
          validParentIds.add(parentId);
        }
      });

      let changed = false;
      const next = new Set<string>();
      previous.forEach((parentId) => {
        if (validParentIds.has(parentId)) {
          next.add(parentId);
        } else {
          changed = true;
        }
      });

      return changed ? next : previous;
    });
  }, [groupChildrenByParentId]);

  const effectsManager = useEffectsManager({
    items,
    units: sortedUnits,
    setItems,
    playerData,
  });

  const availablePlayers = useMemo(() => {
    const playersById = new Map<string, typeof partyData[number]>();
    partyData.forEach((player) => {
      playersById.set(player.id, player);
    });

    if (playerData && !playersById.has(playerData.id)) {
      playersById.set(playerData.id, playerData);
    }

    return Array.from(playersById.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [partyData, playerData]);

  useEffect(() => {
    setCompletedUnits((previous) => {
      if (previous.size === 0) {
        return previous;
      }

      const rootIds = new Set(rootTurnUnits.map((unit) => unit.id));
      let changed = false;
      const filtered = new Set<string>();

      previous.forEach((unitId) => {
        if (rootIds.has(unitId)) {
          filtered.add(unitId);
        } else {
          changed = true;
        }
      });

      return changed ? filtered : previous;
    });
  }, [rootTurnUnits]);

  useEffect(() => {
    if (!currentTurnId) {
      return;
    }

    const validTurnIds = new Set(rootTurnUnits.map((unit) => unit.id));
    if (validTurnIds.has(currentTurnId)) {
      return;
    }

    const fallbackTurnId = rootTurnUnits[0]?.id ?? null;
    setCurrentTurnId(fallbackTurnId);
    void OBR.scene.setMetadata({
      [SettingsConstants.CURRENT_TURN]: fallbackTurnId,
    });
  }, [currentTurnId, rootTurnUnits]);

  // Handler for updating initiative in local state only
  const handleInitiativeChange = (unitId: string, newInitiative: string) => {
    const initiativeValue = Number.parseFloat(newInitiative);
    setUnits(prevUnits =>
      prevUnits.map(unit =>
        unit.id === unitId
          ? { ...unit, initiative: Number.isFinite(initiativeValue) ? initiativeValue : 0 }
          : unit
      )
    );
  };

  // Handler for committing initiative to cache and OBR
  const commitInitiativeChange = (unitId: string, initiativeValue: number) => {
    // Update in cache/metadata
    const updatedItems = items.map(item => {
      if (item.id === unitId) {
        return {
          ...item,
          metadata: {
            ...item.metadata,
            [UnitConstants.INITIATIVE]: initiativeValue
          }
        };
      }
      return item;
    });
    setItems(updatedItems);

    // Update in OBR scene items
    OBR.scene.items.updateItems([unitId], (items) => {
      items[0].metadata[UnitConstants.INITIATIVE] = initiativeValue;
    });
  };

  const getDiceSides = (range: string): number => {
    const trimmed = (range || '').trim();
    const matched = trimmed.match(/(\d+)/);
    const parsed = matched ? parseInt(matched[1], 10) : NaN;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 20;
  };

  const clampNumber = (value: number, min?: number, max?: number): number => {
    if (typeof min === 'number') {
      value = Math.max(min, value);
    }
    if (typeof max === 'number') {
      value = Math.min(max, value);
    }
    return value;
  };

  const resolveNumericInput = (
    rawValue: string,
    currentValue: number,
    options?: { min?: number; max?: number }
  ): number => {
    const trimmed = rawValue.trim();
    const { min, max } = options || {};

    if (trimmed.length === 0) {
      return clampNumber(0, min, max);
    }

    const relativeMatch = trimmed.match(/^([+\-*/])\s*(-?\d+(?:\.\d+)?)$/);
    const infixMatch = trimmed.match(/^(-?\d+(?:\.\d+)?)\s*([+\-*/])\s*(-?\d+(?:\.\d+)?)$/);

    let result: number | null = null;

    if (relativeMatch) {
      const operator = relativeMatch[1];
      const operand = parseFloat(relativeMatch[2]);

      switch (operator) {
        case '+':
          result = currentValue + operand;
          break;
        case '-':
          result = currentValue - operand;
          break;
        case '*':
          result = currentValue * operand;
          break;
        case '/':
          result = operand === 0 ? currentValue : currentValue / operand;
          break;
      }
    } else if (infixMatch) {
      const left = parseFloat(infixMatch[1]);
      const operator = infixMatch[2];
      const right = parseFloat(infixMatch[3]);

      switch (operator) {
        case '+':
          result = left + right;
          break;
        case '-':
          result = left - right;
          break;
        case '*':
          result = left * right;
          break;
        case '/':
          result = right === 0 ? left : left / right;
          break;
      }
    } else {
      const absolute = parseFloat(trimmed);
      if (!Number.isNaN(absolute)) {
        result = absolute;
      }
    }

    if (result === null || !Number.isFinite(result)) {
      return clampNumber(currentValue, min, max);
    }

    return clampNumber(Math.trunc(result), min, max);
  };

  const resolveInitiativeInput = (
    rawValue: string,
    currentValue: number,
    options?: { min?: number; max?: number }
  ): number => {
    const trimmed = rawValue.trim();
    const { min, max } = options || {};

    if (trimmed.length === 0) {
      return clampNumber(0, min, max);
    }

    const relativeMatch = trimmed.match(/^([+\-*/])\s*(-?\d+(?:\.\d+)?)$/);
    const infixMatch = trimmed.match(/^(-?\d+(?:\.\d+)?)\s*([+\-*/])\s*(-?\d+(?:\.\d+)?)$/);

    let result: number | null = null;

    if (relativeMatch) {
      const operator = relativeMatch[1];
      const operand = parseFloat(relativeMatch[2]);

      switch (operator) {
        case '+':
          result = currentValue + operand;
          break;
        case '-':
          result = currentValue - operand;
          break;
        case '*':
          result = currentValue * operand;
          break;
        case '/':
          result = operand === 0 ? currentValue : currentValue / operand;
          break;
      }
    } else if (infixMatch) {
      const left = parseFloat(infixMatch[1]);
      const operator = infixMatch[2];
      const right = parseFloat(infixMatch[3]);

      switch (operator) {
        case '+':
          result = left + right;
          break;
        case '-':
          result = left - right;
          break;
        case '*':
          result = left * right;
          break;
        case '/':
          result = right === 0 ? left : left / right;
          break;
      }
    } else {
      const absolute = parseFloat(trimmed);
      if (!Number.isNaN(absolute)) {
        result = absolute;
      }
    }

    if (result === null || !Number.isFinite(result)) {
      return clampNumber(currentValue, min, max);
    }

    return clampNumber(result, min, max);
  };

  const resolveInitiativeModifierValue = (unitId: string): number => {
    let modifierValue = 0;
    if (initiativeModifierBid) {
      const targetUnit = units.find((unit) => unit.id === unitId);
      if (targetUnit) {
        const rawBidValue = targetUnit.attributes?.[`${EXTENSION_ID}/${initiativeModifierBid}`];
        const numericBidValue = Number(rawBidValue);
        const bidValue = Number.isFinite(numericBidValue) ? numericBidValue : 0;

        const modifierFormula = initiativeModifierExpr
          .replace(/@STAT/gi, `@${initiativeModifierBid}`)
          .replace(/\bx\b/gi, `@${initiativeModifierBid}`);
        const resolved = toResolvedDiceNotation(modifierFormula, {
          bidValueMap: {
            [initiativeModifierBid]: bidValue,
          },
          onMissingBid: 'useZero',
        });

        if (resolved.valid && resolved.notation) {
          const parsedModifier = Number(resolved.notation);
          if (Number.isFinite(parsedModifier)) {
            modifierValue = Math.trunc(parsedModifier);
          }
        }
      }
    }

    return modifierValue;
  };

  const handleRollInitiative = (unitId: string, mode: 'normal' | 'advantage' | 'disadvantage' = 'normal') => {
    const sides = getDiceSides(diceRange);
    const firstRoll = Math.floor(Math.random() * sides) + 1;
    const secondRoll = mode === 'normal' ? null : Math.floor(Math.random() * sides) + 1;

    const baseRoll = secondRoll === null
      ? firstRoll
      : (mode === 'advantage' ? Math.max(firstRoll, secondRoll) : Math.min(firstRoll, secondRoll));

    const modifierValue = resolveInitiativeModifierValue(unitId);

    const rolledValue = baseRoll + modifierValue;
    handleInitiativeChange(unitId, String(rolledValue));
    commitInitiativeChange(unitId, rolledValue);
  };

  const toggleGroupRollSelection = (unitId: string) => {
    setGroupRollSelectedIds((previous) => {
      const next = new Set(previous);
      if (next.has(unitId)) {
        next.delete(unitId);
      } else {
        next.add(unitId);
      }
      return next;
    });
  };

  const handleInitiativeHeaderGroupRollClick = () => {
    if (popcornInitiative) {
      return;
    }

    if (!isGroupRollMode) {
      setIsGroupRollMode(true);
      return;
    }

    const targetUnitIds = Array.from(groupRollSelectedIds);
    targetUnitIds.forEach((unitId) => {
      const liveUnit = units.find((unit) => unit.id === unitId);
      if (!liveUnit || !canInteractWithUnit(liveUnit)) {
        return;
      }

      handleRollInitiative(unitId);
    });

    setGroupRollSelectedIds(new Set());
    setIsGroupRollMode(false);
  };

  const canNestUnitUnder = (childId: string, parentId: string): boolean => {
    if (!childId || !parentId || childId === parentId) {
      return false;
    }

    let cursor: string | null = parentId;
    const seen = new Set<string>();

    while (cursor) {
      if (cursor === childId) {
        return false;
      }
      if (seen.has(cursor)) {
        break;
      }

      seen.add(cursor);
      cursor = effectiveGroupParentById.get(cursor) || null;
    }

    return true;
  };

  const resolveRootGroupParentId = (unitId: string): string => {
    let cursor: string = unitId;
    const seen = new Set<string>();

    while (true) {
      if (seen.has(cursor)) {
        return unitId;
      }

      seen.add(cursor);
      const parentId = effectiveGroupParentById.get(cursor) || null;
      if (!parentId) {
        return cursor;
      }

      cursor = parentId;
    }
  };

  const resolveNormalizedGroupTargetId = (candidateParentId: string): string => {
    return resolveRootGroupParentId(candidateParentId);
  };

  const toggleParentCollapsed = (parentUnitId: string) => {
    setCollapsedParentIds((previous) => {
      const next = new Set(previous);
      if (next.has(parentUnitId)) {
        next.delete(parentUnitId);
      } else {
        next.add(parentUnitId);
      }
      return next;
    });
  };

  const assignGroupParent = async (childUnitId: string, parentUnitId: string) => {
    const normalizedParentId = resolveNormalizedGroupTargetId(parentUnitId);
    if (!canNestUnitUnder(childUnitId, normalizedParentId)) {
      return;
    }

    setUnits((previousUnits) => previousUnits.map((unit) => (
      unit.id === childUnitId
        ? { ...unit, groupParentId: normalizedParentId }
        : unit
    )));

    const updatedItems = items.map((item) => {
      if (item.id !== childUnitId) {
        return item;
      }

      return {
        ...item,
        metadata: {
          ...item.metadata,
            [UnitConstants.GROUP_PARENT]: normalizedParentId,
        },
      };
    });
    setItems(updatedItems);

    await OBR.scene.items.updateItems([childUnitId], (itemsToUpdate) => {
      itemsToUpdate[0].metadata[UnitConstants.GROUP_PARENT] = normalizedParentId;
    });
  };

  const handleInitiativeDraftChange = (unitId: string, newValue: string) => {
    setInitiativeDrafts((prev) => ({
      ...prev,
      [unitId]: newValue,
    }));
  };

  const commitInitiativeInput = (unitId: string, rawValue: string) => {
    const currentValue = units.find((unit) => unit.id === unitId)?.initiative ?? 0;
    const nextValue = resolveInitiativeInput(rawValue, currentValue);

    setInitiativeDrafts((prev) => {
      const { [unitId]: _removed, ...rest } = prev;
      return rest;
    });

    setUnits((prevUnits) =>
      prevUnits.map((unit) =>
        unit.id === unitId ? { ...unit, initiative: nextValue } : unit
      )
    );

    commitInitiativeChange(unitId, nextValue);
  };

  const getElevationBadgeId = (unitId: string): string => `ELE${unitId.slice(3)}`;

  const getImageMinBounds = (unitItem: ElevationBadgeImageLike, sceneGridDpi: number) => {
    const dpiScale = sceneGridDpi / unitItem.grid.dpi;
    const width = unitItem.image.width * dpiScale;
    const height = unitItem.image.height * dpiScale;
    const offsetX = (unitItem.grid.offset.x / unitItem.image.width) * width;
    const offsetY = (unitItem.grid.offset.y / unitItem.image.height) * height;

    return {
      minX: unitItem.position.x - offsetX,
      minY: unitItem.position.y - offsetY,
    };
  };

  const syncElevationBadge = async (unitId: string, elevationValue: number) => {
    const badgeId = getElevationBadgeId(unitId);

    try {
      await OBR.scene.items.deleteItems([badgeId]);
    } catch {
    }

    if (elevationValue === 0) {
      return;
    }

    const unitItem = items.find((item) => item.id === unitId);
    if (!unitItem || !isImage(unitItem)) {
      return;
    }

    const bounds = getImageMinBounds(unitItem, gridDpi);
    const indicator = elevationValue > 0 ? '🡹' : '🡻';
    const elevationLabel = `${indicator}${Math.abs(elevationValue)}`;

    const badge = buildText()
      .id(badgeId)
      .name('Elevation Badge')
      .plainText(elevationLabel)
      .textType('PLAIN')
      .fontWeight(900)
      .fillOpacity(0.95)
      .fillColor('white')
      .strokeWidth(8)
      .strokeColor('black')
      .strokeOpacity(1)
      .fontSize(36)
      .fontFamily('Segoe UI')
      .textAlign('CENTER')
      .position({ x: bounds.minX - 40, y: bounds.minY })
      .metadata({
        [ELEVATION_BADGE_FLAG]: true,
        [ELEVATION_BADGE_OWNER]: unitId,
      })
      .attachedTo(unitId)
      .layer('ATTACHMENT')
      .visible(unitItem.visible)
      .locked(true)
      .disableHit(true)
      .disableAttachmentBehavior(['ROTATION', 'SCALE'])
      .build();

    try {
      await OBR.scene.items.addItems([badge]);
    } catch (error) {
      LOGGER.error('Failed to add elevation badge', unitId, error);
    }
  };

  const handleElevationDraftChange = (unitId: string, newValue: string) => {
    setElevationDrafts((prev) => ({
      ...prev,
      [unitId]: newValue,
    }));
  };

  const resolveAbsoluteNumericInput = (
    rawValue: string,
    currentValue: number,
    options?: { min?: number; max?: number }
  ): number => {
    const trimmed = rawValue.trim();
    const { min, max } = options || {};

    if (!trimmed) {
      return clampNumber(0, min, max);
    }

    const parsed = parseFloat(trimmed);
    if (!Number.isFinite(parsed)) {
      return clampNumber(currentValue, min, max);
    }

    return clampNumber(Math.trunc(parsed), min, max);
  };

  const commitElevationChange = (unitId: string, elevationValueRaw: string) => {
    const currentValue = units.find((unit) => unit.id === unitId)?.elevation ?? 0;
    const elevationValue = resolveAbsoluteNumericInput(elevationValueRaw, currentValue, { min: -999, max: 999 });

    setElevationDrafts((prev) => {
      const { [unitId]: _removed, ...rest } = prev;
      return rest;
    });

    setUnits((prevUnits) =>
      prevUnits.map((unit) =>
        unit.id === unitId ? { ...unit, elevation: elevationValue } : unit
      )
    );

    const updatedItems = items.map((item) => {
      if (item.id === unitId) {
        return {
          ...item,
          metadata: {
            ...item.metadata,
            [ELEVATION_METADATA_KEY]: elevationValue,
          },
        };
      }
      return item;
    });
    setItems(updatedItems);

    OBR.scene.items.updateItems([unitId], (items) => {
      items[0].metadata[ELEVATION_METADATA_KEY] = elevationValue;
    });

    void syncElevationBadge(unitId, elevationValue);
  };

  const maybeResolveNumericAttributeInput = (rawValue: string, currentValue: unknown): string => {
    const trimmed = rawValue.trim();
    if (!trimmed) {
      return rawValue;
    }

    const isRelativeExpression = /^([+\-*/])\s*-?\d+(?:\.\d+)?$/.test(trimmed);
    const isInfixExpression = /^-?\d+(?:\.\d+)?\s*[+\-*/]\s*-?\d+(?:\.\d+)?$/.test(trimmed);
    const isAbsoluteNumber = /^-?\d+(?:\.\d+)?$/.test(trimmed);

    if (!isRelativeExpression && !isInfixExpression && !isAbsoluteNumber) {
      return rawValue;
    }

    const parsedCurrent = typeof currentValue === 'number' ? currentValue : parseFloat(String(currentValue));
    const baseValue = Number.isFinite(parsedCurrent) ? parsedCurrent : 0;
    return String(resolveNumericInput(trimmed, baseValue));
  };

  const commitValueColumnInput = (unitId: string, bid: string, rawValue: string) => {
    const key = `${EXTENSION_ID}/${bid}`;
    const currentValue = items.find((item) => item.id === unitId)?.metadata?.[key];
    const committedValue = maybeResolveNumericAttributeInput(rawValue, currentValue);

    setUnits(prevUnits =>
      prevUnits.map(u =>
        u.id === unitId
          ? {
            ...u,
            attributes: {
              ...u.attributes,
              [key]: committedValue
            }
          }
          : u
      )
    );

    const updatedItems = items.map(item => {
      if (item.id === unitId) {
        return {
          ...item,
          metadata: {
            ...item.metadata,
            [key]: committedValue
          }
        };
      }
      return item;
    });
    setItems(updatedItems);

    OBR.scene.items.updateItems([unitId], (items) => {
      items[0].metadata[key] = committedValue;
    });
  };

  const getAttributeBid = (attribute: RuntimeAttributeLike | null | undefined): string => {
    return String(attribute?.attr_bid ?? attribute?.bid ?? '').trim();
  };

  const getAttributeName = (attribute: RuntimeAttributeLike | null | undefined): string => {
    return String(attribute?.attr_name ?? attribute?.name ?? '').trim();
  };

  const getAttributeAbbr = (attribute: RuntimeAttributeLike | null | undefined): string => {
    return String(attribute?.attr_abbr ?? attribute?.abbr ?? '').trim();
  };

  const getAttributeType = (attribute: RuntimeAttributeLike | null | undefined): string => {
    return String(attribute?.attr_type ?? attribute?.type ?? '').trim().toLowerCase();
  };

  const getAttributeFormula = (attribute: RuntimeAttributeLike | null | undefined): string => {
    return getEffectiveAttributeFormula(attribute);
  };

  const getAttributeMeta = (attribute: RuntimeAttributeLike | null | undefined): SystemAttribute['attr_meta'] => {
    return attribute?.attr_meta ?? attribute?.meta ?? {};
  };

  const resolveAttributeForBid = (bid: string): RuntimeAttributeLike | null => {
    return (attributes.find((attribute) => getAttributeBid(attribute as RuntimeAttributeLike) === bid) as RuntimeAttributeLike | undefined) || null;
  };

  const buildNumericValueMapsForUnit = (unit: Unit) => {
    return buildCompleteValueMaps(
      attributes,
      (bid: string) => unit.attributes?.[`${EXTENSION_ID}/${bid}`],
      getAttributeBid,
      getAttributeType,
      getAttributeFormula,
      getAttributeName,
      getAttributeAbbr
    );
  };

  const resolveAdvantageDisadvantageNotation = (
    notation: string,
    mode: 'advantage' | 'disadvantage'
  ): string | null => {
    const matches = Array.from(notation.matchAll(ADVANTAGE_DICE_PATTERN));
    if (matches.length !== 1) {
      return null;
    }

    const match = matches[0];
    const fullMatch = match[0] || '';
    const rawCount = match[1] || '';
    const sides = match[2] || '';
    const modifier = match[3] || '';
    const matchIndex = match.index;

    if (!fullMatch || !rawCount || !sides || typeof matchIndex !== 'number') {
      return null;
    }

    const diceCount = Number(rawCount);
    if (!Number.isFinite(diceCount) || diceCount !== 1 || modifier) {
      return null;
    }

    const replacement = `2d${sides}${mode === 'advantage' ? 'kh1' : 'kl1'}`;
    return `${notation.slice(0, matchIndex)}${replacement}${notation.slice(matchIndex + fullMatch.length)}`;
  };

  const resolveUnitBidNotation = (unit: Unit, bid: string): { notation: string; actionName: string } | null => {
    const attribute = resolveAttributeForBid(bid);
    const formula = getAttributeFormula(attribute);
    if (formula.length === 0) {
      return null;
    }

    const maps = buildNumericValueMapsForUnit(unit);
    const conversion = toResolvedDiceNotation(formula, {
      bidValueMap: maps.bidValueMap,
      nameValueMap: maps.nameValueMap,
      onMissingBid: 'error',
    });

    if (!conversion.valid || !conversion.notation) {
      LOGGER.warn('Could not resolve notation for initiative list value-column', {
        unitId: unit.id,
        bid,
        error: conversion.error,
      });
      return null;
    }

    return {
      notation: conversion.notation,
      actionName: getAttributeName(resolveAttributeForBid(bid)) || bid,
    };
  };

  const resolveDerivedDisplayValue = (unit: Unit, bid: string): string => {
    const attribute = resolveAttributeForBid(bid);
    const formulaFromMeta = getAttributeMeta(attribute)?.derived?.formula;
    const formula = typeof formulaFromMeta === 'string' && formulaFromMeta.trim().length > 0
      ? formulaFromMeta
      : getAttributeFormula(attribute);

    if (typeof formula !== 'string' || formula.trim().length === 0) {
      return '-';
    }

    const maps = buildNumericValueMapsForUnit(unit);
    const conversion = toResolvedDiceNotation(formula, {
      bidValueMap: maps.bidValueMap,
      nameValueMap: maps.nameValueMap,
      onMissingBid: 'error',
    });

    if (!conversion.valid || !conversion.notation) {
      LOGGER.warn('Could not resolve derived formula for initiative list derived-column', {
        unitId: unit.id,
        bid,
        error: conversion.error,
      });
      return '-';
    }

    const notation = conversion.notation.trim();
    const parsedNumeric = Number(notation);
    if (!Number.isFinite(parsedNumeric)) {
      return notation || '-';
    }

    const precisionRaw = Number(getAttributeMeta(attribute)?.derived?.precision);
    const precision = Number.isFinite(precisionRaw)
      ? Math.max(0, Math.min(Math.trunc(precisionRaw), 8))
      : 0;
    const displayMode = getAttributeMeta(attribute)?.derived?.displayMode;
    const numericDisplay = precision > 0
      ? parsedNumeric.toFixed(precision)
      : String(parsedNumeric);

    if (displayMode === 'percent') {
      return `${numericDisplay}%`;
    }

    return numericDisplay;
  };

  const handleNotationClick = async (unit: Unit, bid: string) => {
    const resolved = resolveUnitBidNotation(unit, bid);
    if (!resolved) {
      return;
    }

    const owner = partyData.find((player) => player.id === unit.createdUserId);
    await sendNotationRoll({
      notation: resolved.notation,
      actionName: resolved.actionName,
      tokenName: unit.name,
      senderId: unit.createdUserId || playerData?.id || 'unknown',
      senderColor: owner?.color || playerData?.color || '#ffffff',
      rollVisibility: currentRollVisibility,
    });
  };

  const handleNotationClickWithMode = async (
    unit: Unit,
    bid: string,
    mode: 'normal' | 'advantage' | 'disadvantage'
  ) => {
    const resolved = resolveUnitBidNotation(unit, bid);
    if (!resolved) {
      return;
    }

    const notation = mode === 'normal'
      ? resolved.notation
      : resolveAdvantageDisadvantageNotation(resolved.notation, mode);

    if (!notation) {
      return;
    }

    const owner = partyData.find((player) => player.id === unit.createdUserId);
    const modeSuffix = mode === 'normal' ? '' : mode === 'advantage' ? t('initiative.modeSuffixAdvantage') : t('initiative.modeSuffixDisadvantage');

    await sendNotationRoll({
      notation,
      actionName: `${resolved.actionName}${modeSuffix}`,
      tokenName: unit.name,
      senderId: unit.createdUserId || playerData?.id || 'unknown',
      senderColor: owner?.color || playerData?.color || '#ffffff',
      rollVisibility: currentRollVisibility,
    });
  };

  const handleListNotationClickWithMode = async (
    context: ListNotationContextMenuState,
    mode: 'normal' | 'advantage' | 'disadvantage'
  ) => {
    const notation = mode === 'normal'
      ? context.notation
      : resolveAdvantageDisadvantageNotation(context.notation, mode);

    if (!notation) {
      return;
    }

    const modeSuffix = mode === 'normal' ? '' : mode === 'advantage' ? t('initiative.modeSuffixAdvantage') : t('initiative.modeSuffixDisadvantage');

    await sendNotationRoll({
      notation,
      actionName: `${context.actionName}${modeSuffix}`,
      tokenName: context.tokenName,
      senderId: context.senderId,
      senderColor: context.senderColor,
      rollVisibility: currentRollVisibility,
    });
  };

  useEffect(() => {
    return () => {
      Object.values(longPressTimersRef.current).forEach((timerId) => {
        window.clearTimeout(timerId);
      });
    };
  }, []);

  useEffect(() => {
    if (!rollableContextMenu && !listNotationContextMenu) {
      return;
    }

    const handleEscapeKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setRollableContextMenu(null);
        setListNotationContextMenu(null);
      }
    };

    window.addEventListener('keydown', handleEscapeKey);
    return () => {
      window.removeEventListener('keydown', handleEscapeKey);
    };
  }, [rollableContextMenu, listNotationContextMenu]);

  const getRollableFieldKey = (unitId: string, bid: string): string => `value-column:${unitId}:${bid}`;
  const getValueDraftKey = (unitId: string, bid: string): string => `${unitId}:${bid}`;

  const isRollableEditing = (fieldKey: string): boolean => {
    return !!rollableEditMode[fieldKey];
  };

  const enableRollableEditMode = (fieldKey: string, input?: HTMLInputElement | null) => {
    setRollableEditMode((prev) => ({
      ...prev,
      [fieldKey]: true,
    }));

    window.setTimeout(() => {
      input?.focus();
      input?.select();
    }, 0);
  };

  const openRollableContextMenu = (state: RollableContextMenuState) => {
    setRollableContextMenu(state);
  };

  const closeRollableContextMenu = () => {
    setRollableContextMenu(null);
  };

  const closeListNotationContextMenu = () => {
    setListNotationContextMenu(null);
  };

  const disableRollableEditMode = (fieldKey: string) => {
    setRollableEditMode((prev) => {
      const { [fieldKey]: _removed, ...rest } = prev;
      return rest;
    });
  };

  const startLongPressEditMode = (fieldKey: string, input: HTMLInputElement) => {
    const existingTimer = longPressTimersRef.current[fieldKey];
    if (existingTimer) {
      window.clearTimeout(existingTimer);
    }

    longPressTimersRef.current[fieldKey] = window.setTimeout(() => {
      suppressNextClickRef.current[fieldKey] = true;
      enableRollableEditMode(fieldKey, input);
      delete longPressTimersRef.current[fieldKey];
    }, LONG_PRESS_MS);
  };

  const cancelLongPressEditMode = (fieldKey: string) => {
    const existingTimer = longPressTimersRef.current[fieldKey];
    if (!existingTimer) {
      return;
    }

    window.clearTimeout(existingTimer);
    delete longPressTimersRef.current[fieldKey];
  };

  const shouldSuppressRollClick = (fieldKey: string): boolean => {
    if (!suppressNextClickRef.current[fieldKey]) {
      return false;
    }

    delete suppressNextClickRef.current[fieldKey];
    return true;
  };

  const canInteractWithUnit = (unit: Unit): boolean => {
    if (!showOwnerOnlyEdit) {
      return true;
    }

    if (isCurrentUserGm) {
      return true;
    }

    const currentPlayerId = playerData?.id;
    if (!currentPlayerId) {
      return false;
    }

    return unit.createdUserId === currentPlayerId;
  };

  const canPlayerSeeUnit = (unit: Unit): boolean => {
    if (isCurrentUserGm) {
      return true;
    }

    return unit.isVisible;
  };

  const shouldObscureUnitStatsForPlayer = (unit: Unit): boolean => {
    if (isCurrentUserGm) {
      return false;
    }

    if (showNonPartyUnits) {
      return false;
    }

    return !unit.isInParty;
  };

  // Deserialize list layout on mount or when listLayout changes
  useEffect(() => {
    if (!isLoading) {
      const columns = deserializeListLayout(listLayout, showCardColumn, t);
      setListColumns(columns);
    }
  }, [listLayout, isLoading, showCardColumn]);

  // Load current turn and round from metadata
  useEffect(() => {
    const savedTurnId = sceneMetadata[SettingsConstants.CURRENT_TURN] as string | undefined;
    const savedRound = sceneMetadata[SettingsConstants.CURRENT_ROUND] as number | undefined;

    if (savedTurnId) {
      setCurrentTurnId(savedTurnId);
    } else if (rootTurnUnits.length > 0) {
      // Initialize with first unit if no saved turn
      setCurrentTurnId(rootTurnUnits[0].id);
    }

    if (savedRound) {
      setCurrentRound(savedRound);
    }
  }, [sceneMetadata, rootTurnUnits]);

  // Handlers for turn navigation
  const handleNext = async () => {
    if (rootTurnUnits.length === 0) return;

    if (currentTurnId) {
      await effectsManager.processEffectsForTurnEvent('end', currentTurnId);
    }

    const currentIndex = rootTurnUnits.findIndex(u => u.id === currentTurnId);
    const nextIndex = currentIndex + 1;

    if (nextIndex >= rootTurnUnits.length) {
      // End of list, go back to top and increment round
      const newRound = currentRound + 1;
      setCurrentRound(newRound);
      setCurrentTurnId(rootTurnUnits[0].id);
      await OBR.scene.setMetadata({
        [SettingsConstants.CURRENT_TURN]: rootTurnUnits[0].id,
        [SettingsConstants.CURRENT_ROUND]: newRound
      });
      await effectsManager.processEffectsForTurnEvent('start', rootTurnUnits[0].id);
    } else {
      // Move to next unit
      setCurrentTurnId(rootTurnUnits[nextIndex].id);
      await OBR.scene.setMetadata({
        [SettingsConstants.CURRENT_TURN]: rootTurnUnits[nextIndex].id
      });
      await effectsManager.processEffectsForTurnEvent('start', rootTurnUnits[nextIndex].id);
    }
  };

  const handlePrevious = async () => {
    if (rootTurnUnits.length === 0) return;

    const currentIndex = rootTurnUnits.findIndex(u => u.id === currentTurnId);
    const prevIndex = currentIndex - 1;

    if (prevIndex < 0) {
      // Beginning of list, go to end and decrement round
      const newRound = Math.max(1, currentRound - 1);
      setCurrentRound(newRound);
      setCurrentTurnId(rootTurnUnits[rootTurnUnits.length - 1].id);
      await OBR.scene.setMetadata({
        [SettingsConstants.CURRENT_TURN]: rootTurnUnits[rootTurnUnits.length - 1].id,
        [SettingsConstants.CURRENT_ROUND]: newRound
      });
    } else {
      // Move to previous unit
      setCurrentTurnId(rootTurnUnits[prevIndex].id);
      await OBR.scene.setMetadata({
        [SettingsConstants.CURRENT_TURN]: rootTurnUnits[prevIndex].id
      });
    }
  };

  // Popcorn Initiative handlers
  const handleUnitClick = async (unitId: string) => {
    if (!popcornInitiative) return;
    if (nestedUnitIds.has(unitId)) return;
    if (completedUnits.has(unitId)) return; // Can't select already completed units

    setCurrentTurnId(unitId);
    await OBR.scene.setMetadata({
      [SettingsConstants.CURRENT_TURN]: unitId
    });
    await effectsManager.processEffectsForTurnEvent('start', unitId);
  };

  const handleEndTurn = async () => {
    if (!currentTurnId) return;
    if (nestedUnitIds.has(currentTurnId)) return;

    await effectsManager.processEffectsForTurnEvent('end', currentTurnId);

    setCompletedUnits(prev => new Set([...prev, currentTurnId]));

    // Check if all units have gone
    if (completedUnits.size + 1 >= rootTurnUnits.length) {
      // All done, but don't auto-advance - let user click New Round
    }
  };

  const handleNewRound = async () => {
    const newRound = currentRound + 1;
    setCurrentRound(newRound);
    setCompletedUnits(new Set());
    setCurrentTurnId(null);

    await OBR.scene.setMetadata({
      [SettingsConstants.CURRENT_TURN]: null,
      [SettingsConstants.CURRENT_ROUND]: newRound
    });
  };

  const handleResetEncounter = async (mode: 'round' | 'clear-list' | 'reset-initiative') => {
    setIsResetting(true);

    try {
      if (mode === 'clear-list') {
        const onListIds = items
          .filter((item) => item.metadata?.[UnitConstants.ON_LIST] === true)
          .map((item) => item.id);

        if (onListIds.length > 0) {
          await OBR.scene.items.updateItems(onListIds, (itemsToUpdate) => {
            itemsToUpdate.forEach((itemToUpdate) => {
              if (itemToUpdate.metadata && UnitConstants.ON_LIST in itemToUpdate.metadata) {
                delete itemToUpdate.metadata[UnitConstants.ON_LIST];
              }
            });
          });

          const updatedItems = items.map((item) => {
            if (item.metadata?.[UnitConstants.ON_LIST] !== true) {
              return item;
            }

            const nextMetadata = { ...(item.metadata || {}) };
            delete nextMetadata[UnitConstants.ON_LIST];
            return {
              ...item,
              metadata: nextMetadata,
            };
          });

          setItems(updatedItems);
        }
      }

      if (mode === 'reset-initiative') {
        const onListIds = items
          .filter((item) => item.metadata?.[UnitConstants.ON_LIST] === true)
          .map((item) => item.id);

        if (onListIds.length > 0) {
          await OBR.scene.items.updateItems(onListIds, (itemsToUpdate) => {
            itemsToUpdate.forEach((itemToUpdate) => {
              itemToUpdate.metadata[UnitConstants.INITIATIVE] = 0;
            });
          });

          const updatedItems = items.map((item) => {
            if (item.metadata?.[UnitConstants.ON_LIST] !== true) {
              return item;
            }

            return {
              ...item,
              metadata: {
                ...(item.metadata || {}),
                [UnitConstants.INITIATIVE]: 0,
              },
            };
          });

          setItems(updatedItems);
          setUnits((prevUnits) =>
            prevUnits.map((unit) => {
              const isOnList = items.some(
                (item) => item.id === unit.id && item.metadata?.[UnitConstants.ON_LIST] === true
              );
              return isOnList ? { ...unit, initiative: 0 } : unit;
            })
          );
          setInitiativeDrafts({});
        }
      }

      const defaultTurnId = mode === 'clear-list'
        ? null
        : mode === 'reset-initiative'
          ? ([...rootTurnUnits].sort((a, b) => a.name.localeCompare(b.name))[0]?.id ?? null)
          : (rootTurnUnits[0]?.id ?? null);
      setCurrentRound(1);
      setCurrentTurnId(defaultTurnId);
      setCompletedUnits(new Set());

      await OBR.scene.setMetadata({
        [SettingsConstants.CURRENT_TURN]: defaultTurnId,
        [SettingsConstants.CURRENT_ROUND]: 1,
      });

      setIsResetModalOpen(false);
    } catch (error) {
      LOGGER.error('Failed to reset encounter state', { mode, error });
    } finally {
      setIsResetting(false);
    }
  };

  const handleUnitNameDoubleClick = async (unitId: string) => {
    const clickedItem = items.find((item) => item.id === unitId);
    if (!clickedItem) {
      return;
    }

    try {
      await ViewportFunctions.CenterViewportOnImage(clickedItem);
    } catch (error) {
      LOGGER.error('Failed to center viewport on unit', unitId, error);
    }
  };

  const handleOpenCardPopover = async (elementId: string, unitId: string) => {
    try {
      const windowHeight = await OBR.viewport.getHeight();
      const modalBuffer = 100;
      const viewableHeight = windowHeight > 800 ? 700 : windowHeight - modalBuffer;

      await OBR.popover.open({
        id: OwlbearIds.CARDSID,
        url: `/pages/forgecard.html?unitid=${encodeURIComponent(unitId)}`,
        height: viewableHeight,
        width: 350,
        anchorElementId: elementId,
        hidePaper: true,
        disableClickAway: true
      });

      void TrackForgeEvent({
        eventName: 'card_popover_opened',
        eventCategory: 'ui',
        playerId: playerData?.id ?? null,
        success: true,
        metadata: {
          unit_id: unitId,
          element_id: elementId,
        },
      });
    } catch (error) {
      LOGGER.error('Failed to open cards popover', error);
    }
  };

  const handleUnitContextMenu = (event: React.MouseEvent, unitId: string) => {
    event.preventDefault();
    event.stopPropagation();
    setOwnerModalError(null);
    setOwnerModalUnitId(unitId);
  };

  const handleAssignOwner = async (playerId: string) => {
    if (!ownerModalUnitId) {
      return;
    }

    const targetItem = items.find((item) => item.id === ownerModalUnitId);
    if (!targetItem) {
      setOwnerModalError(t('initiative.tokenNotFoundInCache'));
      return;
    }

    setIsAssigningOwner(true);
    setOwnerModalError(null);

    try {
      await OBR.scene.items.updateItems([ownerModalUnitId], (itemsToUpdate) => {
        const itemToUpdate = itemsToUpdate[0] as typeof itemsToUpdate[0] & { createdUserId?: string };
        itemToUpdate.createdUserId = playerId;
      });

      const updatedItems = items.map((item) =>
        item.id === ownerModalUnitId
          ? ({ ...item, createdUserId: playerId })
          : item
      );
      setItems(updatedItems);
      setOwnerModalUnitId(null);
    } catch (error) {
      LOGGER.error('Failed to reassign token owner', ownerModalUnitId, playerId, error);
      setOwnerModalError(t('initiative.assignOwnerPermissionError'));
    } finally {
      setIsAssigningOwner(false);
    }
  };

  const handleToggleBossMode = async () => {
    if (!ownerModalUnitId) {
      return;
    }

    const targetItem = items.find((item) => item.id === ownerModalUnitId);
    if (!targetItem) {
      setOwnerModalError(t('initiative.tokenNotFoundInCache'));
      return;
    }

    const isCurrentlyBoss = targetItem.metadata?.[UnitConstants.BOSS_MODE] === true;
    const nextBossState = !isCurrentlyBoss;

    if (nextBossState) {
      const existingBossCount = items.filter((item) => {
        return item.id !== ownerModalUnitId
          && item.metadata?.[UnitConstants.ON_LIST] === true
          && item.metadata?.[UnitConstants.BOSS_MODE] === true;
      }).length;

      if (existingBossCount >= 2) {
        setOwnerModalError(t('initiative.maxBossesError'));
        return;
      }
    }

    setIsUpdatingBossMode(true);
    setOwnerModalError(null);

    try {
      await OBR.scene.items.updateItems([ownerModalUnitId], (itemsToUpdate) => {
        const targetMetadata = { ...(itemsToUpdate[0].metadata || {}) };
        targetMetadata[UnitConstants.BOSS_MODE] = nextBossState;
        itemsToUpdate[0].metadata = targetMetadata;
      });

      const updatedItems = items.map((item) => {
        if (item.id !== ownerModalUnitId) {
          return item;
        }

        return {
          ...item,
          metadata: {
            ...(item.metadata || {}),
            [UnitConstants.BOSS_MODE]: nextBossState,
          },
        };
      });
      setItems(updatedItems);
    } catch (error) {
      LOGGER.error('Failed to toggle boss mode', ownerModalUnitId, error);
      setOwnerModalError(t('initiative.updateBossModeError'));
    } finally {
      setIsUpdatingBossMode(false);
    }
  };

  const handleRemoveUnitFromList = async () => {
    if (!ownerModalUnitId) {
      return;
    }

    const targetItem = items.find((item) => item.id === ownerModalUnitId);
    if (!targetItem) {
      setOwnerModalError(t('initiative.tokenNotFoundInCache'));
      return;
    }

    setIsRemovingUnit(true);
    setOwnerModalError(null);

    try {
      await OBR.scene.items.updateItems([ownerModalUnitId], (itemsToUpdate) => {
        const targetMetadata = { ...(itemsToUpdate[0].metadata || {}) };
        if (UnitConstants.ON_LIST in targetMetadata) {
          delete targetMetadata[UnitConstants.ON_LIST];
        }
        itemsToUpdate[0].metadata = targetMetadata;
      });

      const updatedItems = items.map((item) => {
        if (item.id !== ownerModalUnitId) {
          return item;
        }

        const targetMetadata = { ...(item.metadata || {}) };
        delete targetMetadata[UnitConstants.ON_LIST];

        return {
          ...item,
          metadata: targetMetadata,
        };
      });

      setItems(updatedItems);
      setOwnerModalUnitId(null);
    } catch (error) {
      LOGGER.error('Failed to remove token from initiative list', ownerModalUnitId, error);
      setOwnerModalError(t('initiative.removeUnitError'));
    } finally {
      setIsRemovingUnit(false);
    }
  };

  const handleRemoveUnitFromGroup = async () => {
    if (!ownerModalUnitId) {
      return;
    }

    const targetUnit = units.find((unit) => unit.id === ownerModalUnitId);
    if (!targetUnit || !targetUnit.groupParentId) {
      return;
    }

    setIsRemovingFromGroup(true);
    setOwnerModalError(null);

    try {
      await OBR.scene.items.updateItems([ownerModalUnitId], (itemsToUpdate) => {
        const metadata = { ...(itemsToUpdate[0].metadata || {}) };
        if (UnitConstants.GROUP_PARENT in metadata) {
          delete metadata[UnitConstants.GROUP_PARENT];
        }
        itemsToUpdate[0].metadata = metadata;
      });

      const updatedItems = items.map((item) => {
        if (item.id !== ownerModalUnitId) {
          return item;
        }

        const metadata = { ...(item.metadata || {}) };
        delete metadata[UnitConstants.GROUP_PARENT];
        return {
          ...item,
          metadata,
        };
      });
      setItems(updatedItems);

      setUnits((prevUnits) => prevUnits.map((unit) => (
        unit.id === ownerModalUnitId
          ? { ...unit, groupParentId: null }
          : unit
      )));
    } catch (error) {
      LOGGER.error('Failed to remove unit from group', ownerModalUnitId, error);
      setOwnerModalError(t('initiative.removeFromGroupError'));
    } finally {
      setIsRemovingFromGroup(false);
    }
  };

  const handleUngroupAllChildren = async () => {
    if (!ownerModalUnitId) {
      return;
    }

    const childUnits = groupChildrenByParentId.get(ownerModalUnitId) || [];
    if (childUnits.length === 0) {
      return;
    }

    const childIds = childUnits.map((unit) => unit.id);

    setIsUngroupingChildren(true);
    setOwnerModalError(null);

    try {
      await OBR.scene.items.updateItems(childIds, (itemsToUpdate) => {
        itemsToUpdate.forEach((itemToUpdate) => {
          const metadata = { ...(itemToUpdate.metadata || {}) };
          if (UnitConstants.GROUP_PARENT in metadata) {
            delete metadata[UnitConstants.GROUP_PARENT];
          }
          itemToUpdate.metadata = metadata;
        });
      });

      const childIdSet = new Set(childIds);
      const updatedItems = items.map((item) => {
        if (!childIdSet.has(item.id)) {
          return item;
        }

        const metadata = { ...(item.metadata || {}) };
        delete metadata[UnitConstants.GROUP_PARENT];
        return {
          ...item,
          metadata,
        };
      });
      setItems(updatedItems);

      setUnits((prevUnits) => prevUnits.map((unit) => (
        childIdSet.has(unit.id)
          ? { ...unit, groupParentId: null }
          : unit
      )));
    } catch (error) {
      LOGGER.error('Failed to ungroup all children', ownerModalUnitId, error);
      setOwnerModalError(t('initiative.ungroupAllChildrenError'));
    } finally {
      setIsUngroupingChildren(false);
    }
  };

  const selectedOwnerUnit = useMemo(
    () => (ownerModalUnitId ? sortedUnits.find((unit) => unit.id === ownerModalUnitId) || null : null),
    [ownerModalUnitId, sortedUnits]
  );

  const selectedOwnerItem = useMemo(
    () => (ownerModalUnitId ? items.find((item) => item.id === ownerModalUnitId) || null : null),
    [ownerModalUnitId, items]
  );

  const selectedOwnerIsBoss = selectedOwnerItem?.metadata?.[UnitConstants.BOSS_MODE] === true;
  const selectedOwnerParentId = selectedOwnerUnit ? (effectiveGroupParentById.get(selectedOwnerUnit.id) || null) : null;
  const selectedOwnerHasChildren = !!selectedOwnerUnit && (groupChildrenByParentId.get(selectedOwnerUnit.id)?.length || 0) > 0;

  const selectedListReferenceUnit = useMemo(
    () => (listReferenceModal ? sortedUnits.find((unit) => unit.id === listReferenceModal.unitId) || null : null),
    [listReferenceModal, sortedUnits]
  );

  const selectedListAttribute = useMemo(
    () => (listReferenceModal ? attributes.find((attr) => attr.attr_bid === listReferenceModal.bid) || null : null),
    [attributes, listReferenceModal]
  );

  const selectedListReferenceEntries = useMemo(() => {
    if (!listReferenceModal || !selectedListReferenceUnit) {
      return [];
    }

    const raw = selectedListReferenceUnit.attributes[`${EXTENSION_ID}/${listReferenceModal.bid}`];
    return parseListReferenceEntries(raw);
  }, [listReferenceModal, selectedListReferenceUnit]);

  const selectedListLooksLikeItemList = useMemo(
    () => selectedListReferenceEntries.some((entry) => typeof entry.inUse === 'boolean'),
    [selectedListReferenceEntries]
  );

  const selectedRollableMenuUnit = useMemo(
    () => (rollableContextMenu ? sortedUnits.find((unit) => unit.id === rollableContextMenu.unitId) || null : null),
    [rollableContextMenu, sortedUnits]
  );

  const visibleListColumns = useMemo(() => {
    if (!isListCompact) {
      return listColumns;
    }

    return listColumns.filter((column) => {
      if (column.type === 'initiative' || column.type === 'name') {
        return true;
      }

      return column.type === 'card-column' && showCardColumn;
    });
  }, [isListCompact, listColumns, showCardColumn]);

  const hpBidKeys = useMemo(() => {
    return getConfiguredHpBidKeys(storageContainer, attributes);
  }, [attributes, storageContainer]);

  const displayedUnits = useMemo(
    () => groupedUnits.filter((unit) => canPlayerSeeUnit(unit)),
    [groupedUnits, isCurrentUserGm]
  );

  const selectedListBidValueMap = useMemo(() => {
    if (!selectedListReferenceUnit) {
      return {} as Record<string, number>;
    }

    const map: Record<string, number> = {};

    for (const attribute of attributes) {
      const key = `${EXTENSION_ID}/${attribute.attr_bid}`;
      const rawValue = selectedListReferenceUnit.attributes?.[key];
      if (rawValue === undefined || rawValue === null || rawValue === '') {
        continue;
      }

      const parsed = Number(rawValue);
      if (Number.isFinite(parsed)) {
        map[attribute.attr_bid] = parsed;
      }
    }

    return map;
  }, [selectedListReferenceUnit, attributes]);

  const selectedListNameValueMap = useMemo(() => {
    if (!selectedListReferenceUnit) {
      return {} as Record<string, number>;
    }

    const map: Record<string, number> = {};

    for (const attribute of attributes) {
      const key = `${EXTENSION_ID}/${attribute.attr_bid}`;
      const rawValue = selectedListReferenceUnit.attributes?.[key];
      if (rawValue === undefined || rawValue === null || rawValue === '') {
        continue;
      }

      const parsed = Number(rawValue);
      if (!Number.isFinite(parsed)) {
        continue;
      }

      if (attribute.attr_name) {
        map[attribute.attr_name] = parsed;
      }

      if (attribute.attr_abbr) {
        map[attribute.attr_abbr] = parsed;
      }
    }

    return map;
  }, [selectedListReferenceUnit, attributes]);

  const parseListInlineNotationTokens = (text: string): string[] => {
    const tokens: string[] = [];
    const matches = text.matchAll(/\[([^\[\]]+)\]/g);

    for (const match of matches) {
      const formula = (match[1] || '').trim();
      if (!formula) {
        continue;
      }

      const sanitizedFormula = enableDicePlus
        ? formula.replace(/(\d+d\d+(?:[kd][hl]\d+|!|\{[^{}]+\})?)\s+#[a-z0-9_]+/gi, '$1')
        : formula;

      const conversion = toResolvedDiceNotation(sanitizedFormula, {
        bidValueMap: selectedListBidValueMap,
        nameValueMap: selectedListNameValueMap,
        onMissingBid: 'error',
        allowCurlyTags: enableDicePlus,
      });

      if (!conversion.valid || !conversion.notation) {
        continue;
      }

      tokens.push(conversion.notation);
    }

    return tokens;
  };
  // Adjust window width based on table width
  useEffect(() => {
    if (tableRef.current && visibleListColumns.length > 0) {
      // Wait a bit for the table to fully render
      LOGGER.debug('Adjusting window width based on table size');
      setTimeout(() => {
        if (tableRef.current) {
          const tableWidth = tableRef.current.offsetWidth;
          const totalWidth = tableWidth + 10; // MAGIC NUMBER ALERT: This is the difference in spacing/padding around the table
          const finalWidth = Math.min(totalWidth, 800); // Set width, but cap at a reasonable maximum
          OBR.action.setWidth(finalWidth);
          LOGGER.log('Adjusted window width to ' + finalWidth);
        }
      }, 100);
    }
  }, [isListCompact, visibleListColumns.length, sortedUnits.length]);

  const getIcon = (iconName?: string) => {
    if (!iconName) return null;
    const IconComponent = iconMap[iconName.toLowerCase()];
    return IconComponent ? <IconComponent /> : null;
  };

  const getTooltipHorizontalGeometry = (anchorX: number, tooltipWidth: number) => {
    const viewportPadding = 8;
    const maxLeft = window.innerWidth - tooltipWidth - viewportPadding;
    const left = Math.min(
      Math.max(anchorX - tooltipWidth / 2, viewportPadding),
      Math.max(viewportPadding, maxLeft)
    );
    const arrowX = anchorX - left;

    return {
      left,
      arrowX,
    };
  };

  const getHeaderTooltipPosition = (event: React.MouseEvent<HTMLElement> | React.FocusEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const pointerX = 'clientX' in event ? event.clientX : rect.left + rect.width / 2;
    const topClearance = 72;
    const placement: 'top' | 'bottom' = rect.top > topClearance ? 'top' : 'bottom';

    return {
      anchorX: pointerX,
      y: placement === 'top' ? rect.top : rect.bottom,
      placement,
    };
  };

  const showHeaderTooltip = (
    event: React.MouseEvent<HTMLElement> | React.FocusEvent<HTMLElement>,
    text: string
  ) => {
    const position = getHeaderTooltipPosition(event);
    const estimatedWidth = Math.min(320, Math.max(140, text.length * 7 + 28));
    const geometry = getTooltipHorizontalGeometry(position.anchorX, estimatedWidth);

    setHeaderTooltip({
      text,
      ...position,
      ...geometry,
    });
  };

  const hideHeaderTooltip = () => {
    setHeaderTooltip(null);
  };

  useLayoutEffect(() => {
    if (!headerTooltip || !headerTooltipRef.current) {
      return;
    }

    const measuredWidth = headerTooltipRef.current.getBoundingClientRect().width;
    const nextGeometry = getTooltipHorizontalGeometry(headerTooltip.anchorX, measuredWidth);

    if (
      Math.abs(nextGeometry.left - headerTooltip.left) > 0.5
      || Math.abs(nextGeometry.arrowX - headerTooltip.arrowX) > 0.5
    ) {
      setHeaderTooltip((prev) => {
        if (!prev) {
          return prev;
        }

        return {
          ...prev,
          ...nextGeometry,
        };
      });
    }
  }, [headerTooltip]);

  const renderHeader = (col: ListColumn) => {
    if (col.type === 'initiative') {
      if (popcornInitiative) {
        return <Users />;
      }

      return (
        <HeaderIconButton
          type="button"
          theme={theme}
          $active={isGroupRollMode}
          aria-pressed={isGroupRollMode}
          onClick={(event) => {
            event.stopPropagation();
            handleInitiativeHeaderGroupRollClick();
          }}
        >
          {isGroupRollMode ? <Dices /> : <Users />}
        </HeaderIconButton>
      );
    }
    if (col.type === 'roller') return null;
    if (col.type === 'name') return t('initiative.nameHeader');
    if (col.type === 'card-column') return <FileText />;
    if (col.type === 'divider-column') return null;

    if (col.useIcon) {
      return getIcon(col.iconType || 'star');
    }

    return col.name || col.type;
  };

  const getHeaderSizing = (col: ListColumn): { minWidth?: number; fixedWidth?: number } => {
    if (col.type === 'divider-column') {
      return { fixedWidth: DIVIDER_COLUMN_WIDTH_PX };
    }

    if (col.type === 'initiative') {
      return { minWidth: MIN_INITIATIVE_HEADER_WIDTH_PX };
    }

    if (col.type === 'name') {
      return { minWidth: MIN_NAME_HEADER_WIDTH_PX };
    }

    return { minWidth: MIN_COLUMN_HEADER_WIDTH_PX };
  };

  const renderCell = (col: ListColumn, unit: Unit) => {
    const canInteract = canInteractWithUnit(unit);
    const shouldObscureStats = shouldObscureUnitStatsForPlayer(unit);
    const shouldHideHpNumbersForPlayer = !isCurrentUserGm && !showListHpNumbers;
    const isNestedUnit = nestedUnitIds.has(unit.id);
    const nestedDepth = nestedDepthByUnitId.get(unit.id) || 0;
    const hasChildren = (groupChildrenByParentId.get(unit.id)?.length || 0) > 0;
    const isCollapsedParent = collapsedParentIds.has(unit.id);

    if (shouldObscureStats && col.type !== 'initiative' && col.type !== 'name' && col.type !== 'divider-column') {
      return (
        <DataCell theme={theme}>
          <ObscuredCellMask theme={theme} />
        </DataCell>
      );
    }

    switch (col.type) {
      case 'initiative':
        if (isNestedUnit) {
          return (
            <InitiativeCell theme={theme}>
              <NestedInitiativeMarker theme={theme} $depth={nestedDepth}>└</NestedInitiativeMarker>
            </InitiativeCell>
          );
        }

        if (popcornInitiative) {
          // In popcorn mode, show completion indicator
          return (
            <InitiativeCell theme={theme}>
              <TurnIcon
                onClick={(e) => {
                  e.stopPropagation();
                  if (!canInteract) {
                    return;
                  }
                  if (completedUnits.has(unit.id)) {
                    // Already completed, do nothing
                    return;
                  }
                  if (unit.id === currentTurnId) {
                    // Current unit clicked - end their turn
                    handleEndTurn();
                  } else {
                    // Different unit clicked - select them
                    handleUnitClick(unit.id);
                  }
                }}
              >
                {completedUnits.has(unit.id) ? (
                  <CheckCircle color={theme.OFFSET} />
                ) : unit.id === currentTurnId ? (
                  <ArrowRightCircle color={theme.PRIMARY} />
                ) : (
                  <Circle color={theme.BORDER} />
                )}
              </TurnIcon>
            </InitiativeCell>
          );
        }
        // Normal mode: show initiative input
        const initiativeFieldKey = `initiative:${unit.id}`;
        const isEditingInitiative = isRollableEditing(initiativeFieldKey);
        const isGroupRollSelected = groupRollSelectedIds.has(unit.id);
        return (
          <InitiativeCell theme={theme}>
            <InitiativeInputWrap>
              <InitiativeInput
                theme={theme}
                $isRollable={canInteract && !isEditingInitiative}
                type="text"
                inputMode="decimal"
                value={initiativeDrafts[unit.id] ?? String(unit.initiative)}
                readOnly={!canInteract || !isEditingInitiative}
                onChange={!canInteract || !isEditingInitiative ? undefined : (e) => handleInitiativeDraftChange(unit.id, e.target.value)}
                onBlur={!canInteract || !isEditingInitiative ? undefined : (e) => {
                  commitInitiativeInput(unit.id, e.target.value);
                  disableRollableEditMode(initiativeFieldKey);
                }}
                onClick={() => {
                  if (!canInteract) {
                    return;
                  }
                  if (isEditingInitiative) {
                    return;
                  }

                  if (isGroupRollMode) {
                    toggleGroupRollSelection(unit.id);
                    return;
                  }

                  if (shouldSuppressRollClick(initiativeFieldKey)) {
                    return;
                  }

                  handleRollInitiative(unit.id);
                }}
                onContextMenu={(event) => {
                  if (!canInteract) {
                    return;
                  }
                  event.preventDefault();
                  openRollableContextMenu({
                    kind: 'initiative',
                    fieldKey: initiativeFieldKey,
                    unitId: unit.id,
                    input: event.currentTarget,
                  });
                }}
                onTouchStart={(event) => {
                  if (!canInteract) {
                    return;
                  }
                  if (isEditingInitiative) {
                    return;
                  }
                  startLongPressEditMode(initiativeFieldKey, event.currentTarget);
                }}
                onTouchEnd={() => {
                  cancelLongPressEditMode(initiativeFieldKey);
                }}
                onTouchCancel={() => {
                  cancelLongPressEditMode(initiativeFieldKey);
                }}
                onKeyDown={(e) => {
                  if (!canInteract) {
                    return;
                  }
                  if (!isEditingInitiative && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    if (isGroupRollMode) {
                      toggleGroupRollSelection(unit.id);
                    } else {
                      handleRollInitiative(unit.id);
                    }
                    return;
                  }

                  if (isEditingInitiative && e.key === 'Enter') {
                    e.preventDefault();
                    e.currentTarget.blur();
                  }
                }}
              />
              {isGroupRollMode && isGroupRollSelected && (
                <GroupRollOverlay theme={theme}>
                  <GroupRollBaseLayer theme={theme} />
                  <GroupRollComplementLayer theme={theme} />
                  <GroupRollIcon theme={theme}>
                    <Dices />
                  </GroupRollIcon>
                </GroupRollOverlay>
              )}
            </InitiativeInputWrap>
          </InitiativeCell>
        );

      case 'name':
        const isSelectedByPlayer = selectedTokenIds.has(unit.id);
        return (
          <NameCell
            theme={theme}
            title={t('initiative.rightClickAssignOwner')}
            $outlineColor={unit.ownerNameOutlineColor}
            $isSelected={isSelectedByPlayer}
            $isDropTarget={dropTargetUnitId === unit.id}
            draggable={canInteract}
            onDragStart={canInteract ? (event) => {
              setDraggingUnitId(unit.id);
              event.dataTransfer.setData('text/plain', unit.id);
              event.dataTransfer.effectAllowed = 'move';
            } : undefined}
            onDragEnd={() => {
              setDraggingUnitId(null);
              setDropTargetUnitId(null);
            }}
            onDragOver={canInteract ? (event) => {
              const candidateChildId = draggingUnitId || event.dataTransfer.getData('text/plain');
              if (!candidateChildId) {
                return;
              }

              const normalizedTargetId = resolveNormalizedGroupTargetId(unit.id);
              if (!canNestUnitUnder(candidateChildId, normalizedTargetId)) {
                return;
              }

              event.preventDefault();
              event.dataTransfer.dropEffect = 'move';
              setDropTargetUnitId(normalizedTargetId);
            } : undefined}
            onDragLeave={canInteract ? () => {
              const normalizedTargetId = resolveNormalizedGroupTargetId(unit.id);
              setDropTargetUnitId((previous) => (previous === normalizedTargetId ? null : previous));
            } : undefined}
            onDrop={canInteract ? (event) => {
              event.preventDefault();
              const candidateChildId = draggingUnitId || event.dataTransfer.getData('text/plain');
              setDropTargetUnitId(null);
              setDraggingUnitId(null);

              if (!candidateChildId) {
                return;
              }

              const normalizedTargetId = resolveNormalizedGroupTargetId(unit.id);
              if (!canNestUnitUnder(candidateChildId, normalizedTargetId)) {
                return;
              }

              void assignGroupParent(candidateChildId, normalizedTargetId);
            } : undefined}
            onDoubleClick={() => handleUnitNameDoubleClick(unit.id)}
            onContextMenu={canInteract ? (event) => handleUnitContextMenu(event, unit.id) : undefined}
          >
            <NameCellContent $depth={nestedDepth}>
              {hasChildren && (
                <ParentChevronButton
                  type="button"
                  theme={theme}
                  aria-label={isCollapsedParent ? 'Show children' : 'Hide children'}
                  onClick={(event) => {
                    event.stopPropagation();
                    toggleParentCollapsed(unit.id);
                  }}
                >
                  {isCollapsedParent ? <ChevronRight /> : <ChevronDown />}
                </ParentChevronButton>
              )}
              <span>{unit.isBoss ? `💀 ${unit.name}` : unit.name}</span>
            </NameCellContent>
          </NameCell>
        );

      case 'roller':
        return (
          <RollerCell theme={theme}>
            <RollerButton
              theme={theme}
              disabled={!canInteract}
              onClick={(e) => {
                e.stopPropagation();
                if (!canInteract) {
                  return;
                }
                handleRollInitiative(unit.id);
              }}
              title={t('initiative.rollInitiativeTitle', { max: getDiceSides(diceRange) })}
            >
              <RollerIcon src="/dice.svg" alt={t('initiative.rollIconAlt')} />
            </RollerButton>
          </RollerCell>
        );

      case 'card-column':
        return (
          <DataCell theme={theme}>
            <ActionButton
              id={`card-access-${unit.id}`}
              theme={theme}
              disabled={!canInteract}
              onClick={(e) => {
                e.stopPropagation();
                if (!canInteract) {
                  return;
                }
                void handleOpenCardPopover(e.currentTarget.id, unit.id);
              }}
              title={t('initiative.openCardTitle', { unit: unit.name })}
            >
              <ArrowRightCircle />
            </ActionButton>
          </DataCell>
        );

      case 'value-column':
        return (
          <DataCell theme={theme}>
            <ValueContainer>
              {col.styles?.bidList?.map((bid, idx) => {
                const attribute = resolveAttributeForBid(bid);
                const isRollableInput = isRollableFormula(attribute);
                const fieldKey = getRollableFieldKey(unit.id, bid);
                const valueDraftKey = getValueDraftKey(unit.id, bid);
                const isEditingRollableInput = isRollableInput && isRollableEditing(fieldKey);
                const rawAttrValue = unit.attributes[`${EXTENSION_ID}/${bid}`];
                const valueInputValue = valueDrafts[valueDraftKey]
                  ?? (rawAttrValue === undefined || rawAttrValue === null || rawAttrValue === ''
                    ? '0'
                    : String(rawAttrValue));
                const isHpValueBid = bid === hpBidKeys.currentHpBid || bid === hpBidKeys.maxHpBid;
                const isOwnedByCurrentPlayer = !!currentPlayerId && unit.createdUserId === currentPlayerId;
                const shouldHideThisValueInput = shouldHideHpNumbersForPlayer && isHpValueBid && !isOwnedByCurrentPlayer;

                return (
                  <React.Fragment key={bid}>
                    {idx > 0 && <Divider theme={theme}>{col.styles?.dividers?.[idx - 1] || '/'}</Divider>}
                    {shouldHideThisValueInput ? (
                      <ObscuredValueInputMask
                        theme={theme}
                        $small={col.styles?.bidList && col.styles.bidList.length > 2}
                      />
                    ) : (
                      <ValueInput
                        theme={theme}
                        $isRollable={canInteract && isRollableInput}
                        value={valueInputValue}
                        $small={col.styles?.bidList && col.styles.bidList.length > 2}
                        readOnly={!canInteract || (isRollableInput && !isEditingRollableInput)}
                        onChange={!canInteract || (isRollableInput && !isEditingRollableInput) ? undefined : (e) => {
                          const newValue = e.target.value;
                          setValueDrafts((prev) => ({
                            ...prev,
                            [valueDraftKey]: newValue,
                          }));
                        }}
                        onBlur={!canInteract || (isRollableInput && !isEditingRollableInput) ? undefined : (e) => {
                          commitValueColumnInput(unit.id, bid, e.target.value);
                          setValueDrafts((prev) => {
                            const { [valueDraftKey]: _removed, ...rest } = prev;
                            return rest;
                          });
                          if (isRollableInput) {
                            disableRollableEditMode(fieldKey);
                          }
                        }}
                        onClick={isRollableInput ? () => {
                          if (!canInteract) {
                            return;
                          }
                          if (isEditingRollableInput) {
                            return;
                          }

                          if (shouldSuppressRollClick(fieldKey)) {
                            return;
                          }

                          void handleNotationClick(unit, bid);
                        } : undefined}
                        onContextMenu={isRollableInput ? (event) => {
                          if (!canInteract) {
                            return;
                          }
                          event.preventDefault();
                          openRollableContextMenu({
                            kind: 'attribute',
                            fieldKey,
                            unitId: unit.id,
                            bid,
                            input: event.currentTarget,
                          });
                        } : undefined}
                        onTouchStart={isRollableInput ? (event) => {
                          if (!canInteract) {
                            return;
                          }
                          if (isEditingRollableInput) {
                            return;
                          }
                          startLongPressEditMode(fieldKey, event.currentTarget);
                        } : undefined}
                        onTouchEnd={isRollableInput ? () => {
                          cancelLongPressEditMode(fieldKey);
                        } : undefined}
                        onTouchCancel={isRollableInput ? () => {
                          cancelLongPressEditMode(fieldKey);
                        } : undefined}
                        onKeyDown={(e) => {
                          if (!canInteract) {
                            return;
                          }
                          if (isRollableInput && !isEditingRollableInput && (e.key === 'Enter' || e.key === ' ')) {
                            e.preventDefault();
                            void handleNotationClick(unit, bid);
                            return;
                          }

                          if ((isEditingRollableInput || !isRollableInput) && e.key === 'Enter') {
                            e.preventDefault();
                            e.currentTarget.blur();
                          }
                        }}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </ValueContainer>
          </DataCell>
        );

      case 'list-column':
        return (
          <DataCell theme={theme}>
            <ActionButton
              theme={theme}
              disabled={!canInteract}
              onClick={(event) => {
                event.stopPropagation();
                if (!canInteract) {
                  return;
                }
                const bidId = col.styles?.bidList?.[0];
                if (!bidId) {
                  return;
                }
                setListReferenceModal({
                  unitId: unit.id,
                  bid: bidId,
                });
              }}
              title={t('initiative.openListReference')}
            >
              <BookOpen />
            </ActionButton>
          </DataCell>
        );

      case 'checkbox-column':
        return (
          <DataCell theme={theme}>
            <ValueContainer>
              {col.styles?.bidList?.map(bid => {
                const isActive = !!unit.attributes[`${EXTENSION_ID}/${bid}`];
                const useSlider = col.styles?.inputType === 'slider';
                const updateBoolValue = (newValue: boolean) => {
                  setUnits(prevUnits =>
                    prevUnits.map(u =>
                      u.id === unit.id
                        ? {
                          ...u,
                          attributes: {
                            ...u.attributes,
                            [`${EXTENSION_ID}/${bid}`]: newValue
                          }
                        }
                        : u
                    )
                  );

                  const updatedItems = items.map(item => {
                    if (item.id === unit.id) {
                      return {
                        ...item,
                        metadata: {
                          ...item.metadata,
                          [`${EXTENSION_ID}/${bid}`]: newValue
                        }
                      };
                    }
                    return item;
                  });
                  setItems(updatedItems);

                  OBR.scene.items.updateItems([unit.id], (items) => {
                    items[0].metadata[`${EXTENSION_ID}/${bid}`] = newValue;
                  });
                };

                if (useSlider) {
                  return (
                    <SliderToggleInput
                      key={bid}
                      type="button"
                      theme={theme}
                      $active={isActive}
                      disabled={!canInteract}
                      onClick={!canInteract ? undefined : () => {
                        updateBoolValue(!isActive);
                      }}
                    >
                      <SliderToggleBar theme={theme} $active={isActive} />
                    </SliderToggleInput>
                  );
                }

                return (
                  <CheckboxInput
                    key={bid}
                    theme={theme}
                    type="checkbox"
                    checked={isActive}
                    disabled={!canInteract}
                    onChange={!canInteract ? undefined : (e) => {
                      updateBoolValue(e.target.checked);
                    }}
                  />
                );
              })}
            </ValueContainer>
          </DataCell>
        );

      case 'derived-column': {
        const bidList = col.styles?.bidList || [];
        if (bidList.length === 0) return <DataCell theme={theme}>-</DataCell>;
        return (
          <DataCell theme={theme}>
            <ValueContainer>
              {bidList.map((bid, index) => {
                const attribute = resolveAttributeForBid(bid);
                const isRollableDerived = isRollableFormula(attribute);
                return (
                  <React.Fragment key={bid}>
                    {index > 0 && <Divider theme={theme}>{col.styles?.dividers?.[index - 1] || '/'}</Divider>}
                    <DerivedReadOnlyLabel
                      theme={theme}
                      $isRollable={isRollableDerived}
                      title={t('initiative.derivedValueFormula')}
                      role={isRollableDerived ? 'button' : undefined}
                      tabIndex={isRollableDerived ? 0 : undefined}
                      onClick={isRollableDerived ? () => {
                        void handleNotationClick(unit, bid);
                      } : undefined}
                      onKeyDown={isRollableDerived ? (event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          void handleNotationClick(unit, bid);
                        }
                      } : undefined}
                    >
                      {resolveDerivedDisplayValue(unit, bid)}
                    </DerivedReadOnlyLabel>
                  </React.Fragment>
                );
              })}
            </ValueContainer>
          </DataCell>
        );
      }

      case 'enum-column': {
        const bidId = col.styles?.bidList?.[0];
        if (!bidId) return <DataCell theme={theme}>-</DataCell>;
        const enumAttribute = resolveAttributeForBid(bidId);
        const rawEnumMeta = getAttributeMeta(enumAttribute) as { enum?: { options?: unknown[] } };
        const enumOptions = Array.isArray(rawEnumMeta.enum?.options)
          ? rawEnumMeta.enum.options
            .map((option) => String(option || '').trim())
            .filter((option) => option.length > 0)
          : [];

        const key = `${EXTENSION_ID}/${bidId}`;
        const rawAttrValue = unit.attributes[key];
        const normalizedAttrValue = typeof rawAttrValue === 'string' ? rawAttrValue.trim() : '';
        const selectedValue = enumOptions.includes(normalizedAttrValue)
          ? normalizedAttrValue
          : (enumOptions[0] || '');

        const commitEnum = (nextValue: string) => {
          setUnits(prevUnits =>
            prevUnits.map(u =>
              u.id === unit.id
                ? { ...u, attributes: { ...u.attributes, [key]: nextValue } }
                : u
            )
          );
          const updatedItems = items.map(item => {
            if (item.id === unit.id) {
              return { ...item, metadata: { ...item.metadata, [key]: nextValue } };
            }
            return item;
          });
          setItems(updatedItems);
          OBR.scene.items.updateItems([unit.id], (items) => {
            items[0].metadata[key] = nextValue;
          });
        };

        return (
          <DataCell theme={theme}>
            <ValueContainer>
              <EnumSelect
                theme={theme}
                disabled={!canInteract}
                value={selectedValue}
                onClick={(event) => event.stopPropagation()}
                onChange={!canInteract ? undefined : (event) => {
                  commitEnum(event.target.value);
                }}
              >
                {enumOptions.length === 0 ? (
                  <option value="">No options</option>
                ) : (
                  enumOptions.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))
                )}
              </EnumSelect>
            </ValueContainer>
          </DataCell>
        );
      }

      case 'resource-column': {
        const bidId = col.styles?.bidList?.[0];
        if (!bidId) return <DataCell theme={theme}>-</DataCell>;
        const rawValue = unit.attributes[`${EXTENSION_ID}/${bidId}`];
        const resourceAttribute = attributes.find(
          (attr) => getAttributeBid(attr as RuntimeAttributeLike) === bidId && getAttributeType(attr as RuntimeAttributeLike) === 'resource'
        );
        const resourceObj = rawValue && typeof rawValue === 'object' && !Array.isArray(rawValue)
          ? (rawValue as Record<string, unknown>)
          : null;
        const currentNum = resourceObj ? Number(resourceObj.current ?? 0) : 0;
        const maxNum = resourceObj ? Number(resourceObj.max ?? 0) : 0;

        const commitResource = (newCurrent: number, newMax: number) => {
          const key = `${EXTENSION_ID}/${bidId}`;
          const newValue = { current: newCurrent, max: newMax };
          setUnits(prevUnits =>
            prevUnits.map(u =>
              u.id === unit.id
                ? { ...u, attributes: { ...u.attributes, [key]: newValue } }
                : u
            )
          );
          const updatedItems = items.map(item => {
            if (item.id === unit.id) {
              return { ...item, metadata: { ...item.metadata, [key]: newValue } };
            }
            return item;
          });
          setItems(updatedItems);
          OBR.scene.items.updateItems([unit.id], (items) => {
            items[0].metadata[key] = newValue;
          });
        };

        const showPips = !!getAttributeMeta(resourceAttribute as RuntimeAttributeLike)?.resource?.showPips;
        if (showPips) {
          const rawConfiguredPipCap = Number(getAttributeMeta(resourceAttribute as RuntimeAttributeLike)?.resource?.pipCap);
          const configuredPipCap = Number.isFinite(rawConfiguredPipCap) && rawConfiguredPipCap > 0
            ? Math.round(rawConfiguredPipCap)
            : undefined;
          const pipCapSource = configuredPipCap ?? maxNum;
          if (pipCapSource <= 0) {
            return <DataCell theme={theme}>-</DataCell>;
          }
          const pipCap = Math.max(1, Math.min(pipCapSource, 15));
          const filledPips = Math.max(0, Math.min(currentNum, pipCap));
          return (
            <DataCell theme={theme}>
              <PipContainer>
                {Array.from({ length: pipCap }).map((_, i) => (
                  <Pip
                    key={i}
                    theme={theme}
                    $filled={i < filledPips}
                    disabled={!canInteract}
                    onClick={!canInteract ? undefined : () => {
                      const newCurrent = (i + 1 === filledPips) ? i : i + 1;
                      commitResource(newCurrent, maxNum);
                    }}
                  />
                ))}
              </PipContainer>
            </DataCell>
          );
        }

        return (
          <DataCell theme={theme}>
            <ValueContainer>
              <ValueInput
                theme={theme}
                $isRollable={false}
                value={String(currentNum)}
                $small={false}
                readOnly={!canInteract}
                onChange={!canInteract ? undefined : (e) => {
                  const parsed = Number(e.target.value);
                  if (!isNaN(parsed)) commitResource(parsed, maxNum);
                }}
              />
              <Divider theme={theme}>/</Divider>
              <ValueInput
                theme={theme}
                $isRollable={false}
                value={String(maxNum)}
                $small={false}
                readOnly={!canInteract}
                onChange={!canInteract ? undefined : (e) => {
                  const parsed = Number(e.target.value);
                  if (!isNaN(parsed)) commitResource(currentNum, parsed);
                }}
              />
            </ValueContainer>
          </DataCell>
        );
      }

      case 'special-column':
        const specialIcon = getIcon(col.iconType);
        if (col.styles?.specialType === 'elevation') {
          const elevationDraftValue = elevationDrafts[unit.id];
          return (
            <ElevationSpecialCell
              theme={theme}
              unit={unit}
              canInteract={canInteract}
              elevationDraftValue={elevationDraftValue}
              onElevationDraftChange={handleElevationDraftChange}
              onCommitElevationChange={commitElevationChange}
            />
          );
        } else {
          // Effects
          const activeEffectsCount = effectsManager.getEffectsForUnit(unit.id).length;
          return (
            <EffectsSpecialCell
              theme={theme}
              canInteract={canInteract}
              icon={specialIcon || <Sun />}
              activeEffectsCount={activeEffectsCount}
              onOpen={() => effectsManager.handleOpenEffectsModal(unit.id)}
              onContextMenu={() => effectsManager.handleOpenQuickSetModal(unit.id)}
            />
          );
        }

      case 'divider-column':
        return (
          <DividerCell theme={theme}>
            <DividerPreview>
              {col.styles?.styleDesign === 'zigzag' ? (
                <ZigzagDividerWrap>
                  <ZigzagDividerLine theme={theme} />
                </ZigzagDividerWrap>
              ) : (
                <DividerLine theme={theme} $style={col.styles?.styleDesign} />
              )}
            </DividerPreview>
          </DividerCell>
        );

      default:
        return <DataCell theme={theme}>-</DataCell>;
    }
  };

  if (isLoading) {
    return (
      <ListContainer>
        <ListTitle theme={theme}>Loading...</ListTitle>
      </ListContainer>
    );
  }

  const useCompactTurnControls = isListCompact || isCompactControlLayout;
  const roundLabel = useCompactTurnControls ? `R:${currentRound}` : `Round: ${currentRound}`;
  const shouldInlineUtilityControls = !isListCompact && useCompactTurnControls;

  return (
    <ListContainer>
      <TableWrapper>
        <Table ref={tableRef} theme={theme} $compact={isListCompact}>
          <TableHead theme={theme}>
            <HeaderRow>
              {visibleListColumns.map((col) => {
                const headerDescription = col.description ?? 'This has no description.';
                const headerSizing = getHeaderSizing(col);
                return (
                  <HeaderCell
                    key={col.id}
                    theme={theme}
                    $minWidth={headerSizing.minWidth}
                    $fixedWidth={headerSizing.fixedWidth}
                    onMouseEnter={(event) => showHeaderTooltip(event, headerDescription)}
                    onMouseMove={(event) => showHeaderTooltip(event, headerDescription)}
                    onMouseLeave={hideHeaderTooltip}
                    onFocus={(event) => showHeaderTooltip(event, headerDescription)}
                    onBlur={hideHeaderTooltip}
                  >
                    {renderHeader(col)}
                  </HeaderCell>
                );
              })}
            </HeaderRow>
          </TableHead>
          <TableBody>
            {displayedUnits.map(unit => (
              <DataRow
                key={unit.id}
                $isCurrentTurn={unit.id === currentTurnId}
                theme={theme}
              >
                {visibleListColumns.map(col => (
                  <React.Fragment key={col.id}>
                    {renderCell(col, unit)}
                  </React.Fragment>
                ))}
              </DataRow>
            ))}
          </TableBody>
        </Table>
      </TableWrapper>
      <ControlWrapper theme={theme} $compactMode={useCompactTurnControls}>
        <ControlCenter $compactMode={useCompactTurnControls}>
          {isListCompact ? (
            <>
              {isCurrentUserGm && (
                <ControlButton theme={theme} $compact={true} onClick={handlePrevious}>
                  <ArrowLeft />
                </ControlButton>
              )}
              {isCurrentUserGm && (
                <ControlButton theme={theme} $compact={true} onClick={handleNext}>
                  <ArrowRight />
                </ControlButton>
              )}
            </>
          ) : popcornInitiative ? (
            // Popcorn Initiative controls
            <>
              <ControlButton
                theme={theme}
                onClick={handleEndTurn}
                disabled={!currentTurnId || completedUnits.has(currentTurnId)}
              >
                End Turn
              </ControlButton>
              <RoundDisplay theme={theme} $compactMode={useCompactTurnControls}>
                {roundLabel}
              </RoundDisplay>
              <ControlButton
                theme={theme}
                $compact={useCompactTurnControls}
                onClick={handleNewRound}
                disabled={completedUnits.size < rootTurnUnits.length}
              >
                {useCompactTurnControls ? <ArrowRight /> : t('initiative.next')}
              </ControlButton>
            </>
          ) : (
            // Normal Initiative controls
            <>
              {isCurrentUserGm && (
                <ControlButton theme={theme} $compact={true} onClick={handlePrevious}>
                  <ArrowLeft />
                </ControlButton>
              )}
              <RoundDisplay theme={theme} $compactMode={useCompactTurnControls}>
                {roundLabel}
              </RoundDisplay>
              {isCurrentUserGm && (
                <ControlButton theme={theme} $compact={true} onClick={handleNext}>
                  <ArrowRight />
                </ControlButton>
              )}
            </>
          )}
          {shouldInlineUtilityControls && (
            <>
              <CompactResizeButton
                theme={theme}
                onClick={() => {
                  void handleToggleListSize();
                }}
                title={t('initiative.switchToCompactList')}
              >
                <Minimize2 />
              </CompactResizeButton>
              {isCurrentUserGm && (
                <CompactResizeButton
                  theme={theme}
                  onClick={() => setIsResetModalOpen(true)}
                  disabled={isResetting}
                  title={t('initiative.resetRoundTurnState')}
                >
                  <OctagonX />
                </CompactResizeButton>
              )}
            </>
          )}
          {isListCompact && (
            <CompactResizeButton
              theme={theme}
              onClick={() => {
                void handleToggleListSize();
              }}
              title={t('initiative.switchToFullsizeList')}
            >
              <Maximize2 />
            </CompactResizeButton>
          )}
        </ControlCenter>
        {!isListCompact && !shouldInlineUtilityControls && (
          <FullResizeButton
            theme={theme}
            $hasReset={isCurrentUserGm}
            onClick={() => {
              void handleToggleListSize();
            }}
            title={t('initiative.switchToCompactList')}
          >
            <Minimize2 />
          </FullResizeButton>
        )}
        {isCurrentUserGm && !isListCompact && !shouldInlineUtilityControls && (
          <ResetButton
            theme={theme}
            onClick={() => setIsResetModalOpen(true)}
            disabled={isResetting}
            title={t('initiative.resetRoundTurnState')}
          >
            <OctagonX />
          </ResetButton>
        )}
      </ControlWrapper>
      {headerTooltip && (
        <HeaderTooltipBubble
          ref={headerTooltipRef}
          theme={theme}
          $left={headerTooltip.left}
          $y={headerTooltip.y}
          $placement={headerTooltip.placement}
          $arrowX={headerTooltip.arrowX}
          role="tooltip"
        >
          {headerTooltip.text}
        </HeaderTooltipBubble>
      )}
      <PopupModal
        isOpen={!!ownerModalUnitId}
        title={selectedOwnerUnit ? t('initiative.unitTitle', { unit: selectedOwnerUnit.name }) : t('initiative.unitFallbackTitle')}
        onClose={() => {
          if (isAssigningOwner || isUpdatingBossMode || isRemovingUnit || isRemovingFromGroup || isUngroupingChildren) return;
          setOwnerModalUnitId(null);
          setOwnerModalError(null);
        }}
        closeOnOverlayClick={!isAssigningOwner && !isUpdatingBossMode && !isRemovingUnit && !isRemovingFromGroup && !isUngroupingChildren}
        maxWidth="520px"
      >
        <OwnerPickerHint theme={theme}>
          {t('initiative.selectOwnerHint')}
        </OwnerPickerHint>

        <OwnerPickerList>
          {availablePlayers.map((player) => (
            <OwnerPickerButton
              key={player.id}
              theme={theme}
              $isCurrent={selectedOwnerItem?.createdUserId === player.id}
              onClick={() => handleAssignOwner(player.id)}
              disabled={isAssigningOwner || isUpdatingBossMode || isRemovingUnit || isRemovingFromGroup || isUngroupingChildren}
            >
              {player.name}
              {selectedOwnerItem?.createdUserId === player.id ? t('initiative.currentSuffix') : ''}
            </OwnerPickerButton>
          ))}
          {selectedOwnerHasChildren && (
            <OwnerPickerButton
              theme={theme}
              onClick={() => {
                void handleUngroupAllChildren();
              }}
              disabled={isAssigningOwner || isUpdatingBossMode || isRemovingUnit || isRemovingFromGroup || isUngroupingChildren}
            >
              {isUngroupingChildren ? t('initiative.ungroupingAllChildren') : t('initiative.ungroupAllChildren')}
            </OwnerPickerButton>
          )}
          {selectedOwnerParentId && (
            <OwnerPickerButton
              theme={theme}
              onClick={() => {
                void handleRemoveUnitFromGroup();
              }}
              disabled={isAssigningOwner || isUpdatingBossMode || isRemovingUnit || isRemovingFromGroup || isUngroupingChildren}
            >
              {isRemovingFromGroup ? t('initiative.removingFromGroup') : t('initiative.removeFromGroup')}
            </OwnerPickerButton>
          )}
          <OwnerPickerButton
            theme={theme}
            onClick={() => {
              void handleRemoveUnitFromList();
            }}
            disabled={isAssigningOwner || isUpdatingBossMode || isRemovingUnit || isRemovingFromGroup || isUngroupingChildren}
          >
            {isRemovingUnit ? t('initiative.removing') : t('initiative.removeUnitFromList')}
          </OwnerPickerButton>
        </OwnerPickerList>

        <OwnerModalSeparator theme={theme} />

        <BossModeSection theme={theme}>
          <div>
            <BossModeLabel theme={theme}>{t('initiative.bossMode')}</BossModeLabel>
            <BossModeHint theme={theme}>{t('initiative.bossModeHint')}</BossModeHint>
          </div>
          <BossModeToggleWrap>
            <BossModeToggle
              type="button"
              theme={theme}
              $active={selectedOwnerIsBoss}
              disabled={isAssigningOwner || isUpdatingBossMode || isRemovingUnit || isRemovingFromGroup || isUngroupingChildren}
              aria-label={t('initiative.toggleBossModeAria')}
              aria-pressed={selectedOwnerIsBoss}
              onClick={() => {
                void handleToggleBossMode();
              }}
            />
          </BossModeToggleWrap>
        </BossModeSection>
        {ownerModalError && <OwnerPickerError theme={theme}>{ownerModalError}</OwnerPickerError>}
      </PopupModal>

      <PopupModal
        isOpen={!!rollableContextMenu}
        title={
          rollableContextMenu?.kind === 'initiative'
            ? t('initiative.initiativeTitle', { unit: selectedRollableMenuUnit?.name || t('initiative.unitFallbackTitle') })
            : (resolveAttributeForBid(rollableContextMenu?.bid || '')?.attr_name || t('initiative.rollOptionsTitle'))
        }
        onClose={closeRollableContextMenu}
        maxWidth="460px"
      >
        <OwnerPickerHint theme={theme}>
          {t('initiative.chooseRollableAction')}
        </OwnerPickerHint>
        <OwnerPickerList>
          <OwnerPickerButton
            theme={theme}
            onClick={() => {
              if (!rollableContextMenu) {
                return;
              }

              closeRollableContextMenu();
              enableRollableEditMode(rollableContextMenu.fieldKey, rollableContextMenu.input);
            }}
          >
            {t('initiative.editValue')}
          </OwnerPickerButton>

          {(() => {
            if (!rollableContextMenu || !selectedRollableMenuUnit) {
              return null;
            }

            const privateToggle = (
              <PrivateToggleRow theme={theme}>
                <PrivateToggleLabel theme={theme}>Private</PrivateToggleLabel>
                <PrivateToggleSwitch
                  type="button"
                  theme={theme}
                  $isOn={currentRollVisibility === 'SELF'}
                  aria-label="Private"
                  aria-checked={currentRollVisibility === 'SELF'}
                  onClick={() => {
                    setCurrentRollVisibility(currentRollVisibility === 'ALL' ? 'SELF' : 'ALL');
                  }}
                />
              </PrivateToggleRow>
            );

            if (rollableContextMenu.kind === 'initiative') {
              return (
                <>
                  <RollActionRow>
                    <RollActionButton
                      theme={theme}
                      onClick={() => {
                        closeRollableContextMenu();
                        handleRollInitiative(rollableContextMenu.unitId, 'normal');
                      }}
                    >
                      {t('initiative.rollIconAlt')}
                    </RollActionButton>
                    {privateToggle}
                  </RollActionRow>
                  <OwnerPickerButton
                    theme={theme}
                    onClick={() => {
                      closeRollableContextMenu();
                      handleRollInitiative(rollableContextMenu.unitId, 'advantage');
                    }}
                  >
                    {t('initiative.rollWithAdvantage')}
                  </OwnerPickerButton>
                  <OwnerPickerButton
                    theme={theme}
                    onClick={() => {
                      closeRollableContextMenu();
                      handleRollInitiative(rollableContextMenu.unitId, 'disadvantage');
                    }}
                  >
                    {t('initiative.rollWithDisadvantage')}
                  </OwnerPickerButton>
                </>
              );
            }

            const targetBid = rollableContextMenu.bid || '';
            const resolved = resolveUnitBidNotation(selectedRollableMenuUnit, targetBid);
            if (!resolved) {
              return null;
            }

            const advantageNotation = resolveAdvantageDisadvantageNotation(resolved.notation, 'advantage');
            const disadvantageNotation = resolveAdvantageDisadvantageNotation(resolved.notation, 'disadvantage');

            if (!advantageNotation || !disadvantageNotation) {
              return null;
            }

            return (
              <>
                <RollActionRow>
                  <RollActionButton
                    theme={theme}
                    onClick={() => {
                      closeRollableContextMenu();
                      void handleNotationClickWithMode(selectedRollableMenuUnit, targetBid, 'normal');
                    }}
                  >
                    {t('initiative.rollIconAlt')}
                  </RollActionButton>
                  {privateToggle}
                </RollActionRow>
                <OwnerPickerButton
                  theme={theme}
                  onClick={() => {
                    closeRollableContextMenu();
                    void handleNotationClickWithMode(selectedRollableMenuUnit, targetBid, 'advantage');
                  }}
                >
                  {t('initiative.rollWithAdvantage')}
                </OwnerPickerButton>
                <OwnerPickerButton
                  theme={theme}
                  onClick={() => {
                    closeRollableContextMenu();
                    void handleNotationClickWithMode(selectedRollableMenuUnit, targetBid, 'disadvantage');
                  }}
                >
                  {t('initiative.rollWithDisadvantage')}
                </OwnerPickerButton>
              </>
            );
          })()}
        </OwnerPickerList>
      </PopupModal>

      <EffectsManagerModal manager={effectsManager} />

      <PopupModal
        isOpen={isResetModalOpen}
        title={t('initiative.resetEncounterTitle')}
        onClose={() => {
          if (isResetting) return;
          setIsResetModalOpen(false);
        }}
        closeOnOverlayClick={!isResetting}
        maxWidth="460px"
      >
        <OwnerPickerHint theme={theme}>
          {t('initiative.chooseResetMode')}
        </OwnerPickerHint>
        <OwnerPickerList>
          <OwnerPickerButton
            theme={theme}
            onClick={() => {
              void handleResetEncounter('round');
            }}
            disabled={isResetting}
          >
            {isResetting ? t('initiative.resetting') : t('initiative.resetRound')}
          </OwnerPickerButton>
          <OwnerPickerButton
            theme={theme}
            onClick={() => {
              void handleResetEncounter('reset-initiative');
            }}
            disabled={isResetting}
          >
            {isResetting ? t('initiative.resetting') : t('initiative.resetRoundAndInitiative')}
          </OwnerPickerButton>
          <OwnerPickerButton
            theme={theme}
            onClick={() => {
              void handleResetEncounter('clear-list');
            }}
            disabled={isResetting}
          >
            {isResetting ? t('initiative.resetting') : t('initiative.resetRoundAndClearList')}
          </OwnerPickerButton>
        </OwnerPickerList>
      </PopupModal>

      <PopupModal
        isOpen={!!listReferenceModal}
        title={selectedListReferenceUnit
          ? t('initiative.listReferenceTitle', {
            attribute: selectedListAttribute?.attr_name || t('initiative.listReferenceFallback'),
            unit: selectedListReferenceUnit.name,
          })
          : t('initiative.listReferenceFallback')}
        onClose={() => {
          setListReferenceModal(null);
        }}
        maxWidth="620px"
      >
        <ListReferenceSection>
          <ListReferenceHint theme={theme}>
          </ListReferenceHint>

          {selectedListReferenceEntries.length === 0 ? (
            <ListReferenceEmpty theme={theme}>{t('initiative.noEntries')}</ListReferenceEmpty>
          ) : (
            <ListReferenceItems>
              {selectedListReferenceEntries.map((entry) => (
                <ListReferenceItem key={entry.id} theme={theme}>
                  <ListReferenceTitleRow>
                    {selectedListLooksLikeItemList ? (
                      <ListReferenceUseCheckbox type="checkbox" checked={!!entry.inUse} readOnly tabIndex={-1} />
                    ) : null}
                    <ListReferenceName theme={theme}>{entry.name || t('initiative.unnamed')}</ListReferenceName>
                  </ListReferenceTitleRow>
                  {entry.description ? (
                    <ListReferenceDescription theme={theme}>{entry.description}</ListReferenceDescription>
                  ) : null}
                  {(() => {
                    const inlineNotationTokens = parseListInlineNotationTokens(entry.description || '');

                    if (inlineNotationTokens.length === 0) {
                      return null;
                    }

                    return (
                      <ListReferenceInlineNotationRow>
                        {inlineNotationTokens.map((notation, index) => (
                          <ListReferenceInlineNotationButton
                            key={`${entry.id}-inline-notation-${index}`}
                            type="button"
                            theme={theme}
                            onClick={() => {
                              const listOwner = selectedListReferenceUnit?.createdUserId
                                ? partyData.find((player) => player.id === selectedListReferenceUnit.createdUserId)
                                : null;
                              void sendNotationRoll({
                                notation,
                                actionName: entry.name || selectedListAttribute?.attr_name || t('initiative.listRoll'),
                                tokenName: selectedListReferenceUnit?.name || t('initiative.unknown'),
                                senderId: selectedListReferenceUnit?.createdUserId || playerData?.id || 'unknown',
                                senderColor: listOwner?.color || playerData?.color || '#ffffff',
                              });
                            }}
                            onContextMenu={(event) => {
                              event.preventDefault();
                              const listOwner = selectedListReferenceUnit?.createdUserId
                                ? partyData.find((player) => player.id === selectedListReferenceUnit.createdUserId)
                                : null;
                              setListNotationContextMenu({
                                notation,
                                actionName: entry.name || selectedListAttribute?.attr_name || t('initiative.listRoll'),
                                tokenName: selectedListReferenceUnit?.name || t('initiative.unknown'),
                                senderId: selectedListReferenceUnit?.createdUserId || playerData?.id || 'unknown',
                                senderColor: listOwner?.color || playerData?.color || '#ffffff',
                              });
                            }}
                            title={notation}
                          >
                            {notation}
                          </ListReferenceInlineNotationButton>
                        ))}
                      </ListReferenceInlineNotationRow>
                    );
                  })()}
                </ListReferenceItem>
              ))}
            </ListReferenceItems>
          )}
        </ListReferenceSection>
      </PopupModal>

      <PopupModal
        isOpen={!!listNotationContextMenu}
        title={listNotationContextMenu?.actionName || t('initiative.rollOptionsTitle')}
        onClose={closeListNotationContextMenu}
        maxWidth="460px"
        zIndexBase={12000}
      >
        <OwnerPickerHint theme={theme}>
          {t('initiative.chooseRollMode')}
        </OwnerPickerHint>
        <OwnerPickerList>
          {(() => {
            if (!listNotationContextMenu) {
              return null;
            }

            const advantageNotation = resolveAdvantageDisadvantageNotation(listNotationContextMenu.notation, 'advantage');
            const disadvantageNotation = resolveAdvantageDisadvantageNotation(listNotationContextMenu.notation, 'disadvantage');

            if (!advantageNotation || !disadvantageNotation) {
              return null;
            }

            return (
              <>
                <RollActionRow>
                  <RollActionButton
                    theme={theme}
                    onClick={() => {
                      if (!listNotationContextMenu) {
                        return;
                      }
                      closeListNotationContextMenu();
                      void handleListNotationClickWithMode(listNotationContextMenu, 'normal');
                    }}
                  >
                    {t('initiative.rollIconAlt')}
                  </RollActionButton>
                  <PrivateToggleRow theme={theme}>
                    <PrivateToggleLabel theme={theme}>Private</PrivateToggleLabel>
                    <PrivateToggleSwitch
                      type="button"
                      theme={theme}
                      $isOn={currentRollVisibility === 'SELF'}
                      aria-label="Private"
                      aria-checked={currentRollVisibility === 'SELF'}
                      onClick={() => {
                        setCurrentRollVisibility(currentRollVisibility === 'ALL' ? 'SELF' : 'ALL');
                      }}
                    />
                  </PrivateToggleRow>
                </RollActionRow>
                <OwnerPickerButton
                  theme={theme}
                  onClick={() => {
                    if (!listNotationContextMenu) {
                      return;
                    }
                    closeListNotationContextMenu();
                    void handleListNotationClickWithMode(listNotationContextMenu, 'advantage');
                  }}
                >
                  {t('initiative.rollWithAdvantage')}
                </OwnerPickerButton>
                <OwnerPickerButton
                  theme={theme}
                  onClick={() => {
                    if (!listNotationContextMenu) {
                      return;
                    }
                    closeListNotationContextMenu();
                    void handleListNotationClickWithMode(listNotationContextMenu, 'disadvantage');
                  }}
                >
                  {t('initiative.rollWithDisadvantage')}
                </OwnerPickerButton>
              </>
            );
          })()}
        </OwnerPickerList>
      </PopupModal>
    </ListContainer>
  );
};
