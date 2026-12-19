/**
 * Канвас на аутфит (3:4). Режим „само показване“ или редактиране с жестове.
 *
 * Жестовете са върху целия канвас, не върху всяка дреха:
 *  - първият пръст избира най-горната дреха под него (hitTest) и я мести;
 *  - pinch / завъртане с два пръста действат върху избраната дреха, където и
 *    да са пръстите (дрехите често са твърде малки за два пръста отгоре).
 * Мащабът и ъгълът се смятат от суровите докосвания (разстояние и ъгъл между
 * двата пръста), не от Pinch/Rotation на gesture-handler — в web те се
 * активират късно и губят началото на жеста.
 * По време на жеста промените са локален state; при край се прилагат към
 * placements на родителя. Callback-ите вървят на JS нишката (без worklets) —
 * при няколко дрехи това е достатъчно бързо и работи еднакво в web и native.
 */
import { Image } from 'expo-image';
import { useLayoutEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import {
  GestureDetector,
  GestureStateManager,
  useManualGesture,
  type GestureTouchEvent,
} from 'react-native-gesture-handler';

import {
  applyLive,
  boxFor,
  hitTest,
  NO_LIVE,
  normalizeZ,
  startTracking,
  trackMove,
  type Live,
  type Placement,
  type TouchTracker,
} from '@/lib/outfitCanvas';
import { colors, layout, radius } from '@/theme';

type CommonProps = {
  placements: readonly Placement[];
  /** item_id → URL на изрязаната снимка. */
  images: ReadonlyMap<string, string>;
  /** Фиксирана ширина; иначе заема ширината на родителя. */
  width?: number;
};

type EditProps = CommonProps & {
  editable: true;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onChange: (update: (ps: Placement[]) => Placement[]) => void;
};

type Props = (CommonProps & { editable?: false }) | EditProps;

export function OutfitCanvas(props: Props) {
  const [measured, setMeasured] = useState(0);
  const w = props.width ?? measured;
  const h = w / layout.canvasAspect;

  const onLayout = (e: LayoutChangeEvent) => {
    if (props.width === undefined) setMeasured(e.nativeEvent.layout.width);
  };

  const frame: StyleProp<ViewStyle> = [
    styles.canvas,
    props.width !== undefined ? { width: w } : null,
    { height: h || undefined },
  ];

  if (!props.editable) {
    return (
      <View style={[frame, styles.static]} onLayout={onLayout}>
        {w > 0 ? <Items placements={props.placements} images={props.images} w={w} h={h} /> : null}
      </View>
    );
  }
  return <EditableCanvas {...props} w={w} h={h} frame={frame} onLayout={onLayout} />;
}

function EditableCanvas(
  props: EditProps & {
    w: number;
    h: number;
    frame: StyleProp<ViewStyle>;
    onLayout: (e: LayoutChangeEvent) => void;
  },
) {
  const [live, setLiveState] = useState<Live>(NO_LIVE);
  const liveRef = useRef<Live>(NO_LIVE);
  const tracker = useRef<TouchTracker | null>(null);
  const active = useRef(false);

  // Callback-ите на жеста четат актуалните props през ref.
  const s = useRef(props);
  // Жестовете се случват след commit → layout effect е достатъчно рано.
  useLayoutEffect(() => {
    s.current = props;
  });

  const setLive = (l: Live) => {
    liveRef.current = l;
    setLiveState(l);
  };

  const finish = (handlerTag: number) => {
    tracker.current = null;
    const { selectedId, onChange, w, h } = s.current;
    const l = liveRef.current;
    if (selectedId && l !== NO_LIVE) onChange((ps) => applyLive(ps, selectedId, l, w, h));
    setLive(NO_LIVE);
    if (active.current) {
      active.current = false;
      GestureStateManager.deactivate(handlerTag);
    }
  };

  /** Пръстите, които остават след това събитие (вдигнатите ги махаме). */
  const remaining = (e: GestureTouchEvent) =>
    e.allTouches.filter((t) => !e.changedTouches.some((c) => c.id === t.id));

  // Manual gesture: само подава суровите докосвания; математиката е в outfitCanvas.ts.
  const gesture = useManualGesture({
    disableReanimated: true,
    runOnJS: true,
    onTouchesDown: (e) => {
      if (!tracker.current) {
        // Първи пръст: избира най-горната дреха под него (или маха избора).
        const first = e.allTouches[0];
        if (!first) return;
        const { placements, w, h, onSelect, selectedId } = s.current;
        const hit = hitTest(placements, first.x, first.y, w, h);
        if (hit !== selectedId) onSelect(hit);
        if (!hit) return;
        s.current = { ...s.current, selectedId: hit };
        active.current = true;
        GestureStateManager.activate(e.handlerTag);
      }
      tracker.current = startTracking(e.allTouches, liveRef.current);
    },
    onTouchesMove: (e) => {
      if (tracker.current && s.current.selectedId) {
        setLive(trackMove(tracker.current, e.allTouches));
      }
    },
    onTouchesUp: (e) => {
      if (!tracker.current) return;
      const left = remaining(e);
      if (left.length === 0) finish(e.handlerTag);
      else tracker.current = startTracking(left, liveRef.current);
    },
    onTouchesCancel: (e) => {
      if (tracker.current) finish(e.handlerTag);
    },
  });

  // Живият вид на избраната дреха = запазена позиция + натрупаното от жеста.
  const shown =
    live === NO_LIVE || !props.selectedId
      ? props.placements
      : applyLive(props.placements, props.selectedId, live, props.w, props.h);

  return (
    <GestureDetector gesture={gesture}>
      <View style={props.frame} onLayout={props.onLayout} testID="outfit-canvas">
        {props.w > 0 ? (
          <Items
            placements={shown}
            images={props.images}
            w={props.w}
            h={props.h}
            selectedId={props.selectedId}
          />
        ) : null}
      </View>
    </GestureDetector>
  );
}

function Items(props: {
  placements: readonly Placement[];
  images: ReadonlyMap<string, string>;
  w: number;
  h: number;
  selectedId?: string | null;
}) {
  return (
    <>
      {normalizeZ(props.placements).map((p) => {
        const { cx, cy, size } = boxFor(p, props.w, props.h);
        const uri = props.images.get(p.item_id);
        return (
          <View
            key={p.item_id}
            pointerEvents="none"
            style={[
              styles.item,
              {
                left: cx - size / 2,
                top: cy - size / 2,
                width: size,
                height: size,
                transform: [{ rotate: `${p.rotation}deg` }],
              },
              p.item_id === props.selectedId && styles.selected,
            ]}
          >
            {uri ? <Image source={{ uri }} style={styles.fill} contentFit="contain" /> : null}
          </View>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  canvas: {
    width: '100%',
    backgroundColor: colors.itemCard,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  static: {},
  item: { position: 'absolute' },
  selected: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.accent,
    borderRadius: radius.sm,
  },
  fill: { width: '100%', height: '100%' },
});
