import { getReact, e } from "../../host/react";
import { chartSkin } from "../meter/chartSkin";

export type ChartSeries = {
  label: string;
  color: string;
  values: number[];
};

export type MetricChartProps = {
  width?: number;
  height?: number;
  series: ChartSeries[];
  emptyText?: string;
  /** Area fill under lines (realtime). */
  fill?: boolean;
  /** Stack series (compare). */
  stack?: boolean;
  /** Normalize each sample to 100%. */
  normalize?: boolean;
  /** Running sum per series. */
  integrate?: boolean;
  /** The sample under the mouse, or null once it leaves */
  onHoverSample?: (ev: MouseEvent, index: number | null) => void;
};

const PAD_L = 6;
const PAD_R = 6;

function transformValues(
  series: ChartSeries[],
  opts: { stack?: boolean; normalize?: boolean; integrate?: boolean },
): ChartSeries[] {
  let out = series.map((s) => ({
    ...s,
    values: s.values.slice(),
  }));
  if (opts.integrate) {
    for (let s = 0; s < out.length; s++) {
      let sum = 0;
      for (let i = 0; i < out[s].values.length; i++) {
        sum += out[s].values[i] || 0;
        out[s].values[i] = sum;
      }
    }
  }
  if (opts.stack || opts.normalize) {
    const len = out.reduce((m, s) => Math.max(m, s.values.length), 0);
    const stacked: ChartSeries[] = out.map((s) => ({
      ...s,
      values: new Array(len).fill(0),
    }));
    for (let i = 0; i < len; i++) {
      let total = 0;
      const raw: number[] = [];
      for (let s = 0; s < out.length; s++) {
        const v = out[s].values[i] || 0;
        raw.push(v);
        total += v;
      }
      let run = 0;
      for (let s = 0; s < out.length; s++) {
        let v = raw[s];
        if (opts.normalize && total > 0) v = (v / total) * 100;
        if (opts.stack) {
          run += v;
          stacked[s].values[i] = run;
        } else {
          stacked[s].values[i] = v;
        }
      }
    }
    out = stacked;
  }
  return out;
}

/** Lightweight canvas line / area / stack chart. */
export function MetricChart(props: MetricChartProps): any {
  const React = getReact();
  const ref = React.useRef(null);
  const width = props.width || 280;
  const height = props.height || 100;
  const emptyText = props.emptyText || "No samples yet";
  const series = transformValues(props.series || [], {
    stack: props.stack,
    normalize: props.normalize,
    integrate: props.integrate,
  });

  React.useEffect(() => {
    const canvas = ref.current as HTMLCanvasElement | null;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.clearRect(0, 0, width, height);
    const skin = chartSkin(canvas);
    ctx.fillStyle = skin.background;
    ctx.fillRect(0, 0, width, height);

    let maxPoints = 0;
    let maxVal = 0;
    for (let s = 0; s < series.length; s++) {
      const vals = series[s].values;
      maxPoints = Math.max(maxPoints, vals.length);
      for (let i = 0; i < vals.length; i++) {
        maxVal = Math.max(maxVal, vals[i] || 0);
      }
    }

    if (maxPoints < 2 || maxVal <= 0) {
      ctx.fillStyle = "#888";
      ctx.font = `15px ${skin.fontFamily}`;
      ctx.textAlign = "center";
      ctx.fillText(emptyText, width / 2, height / 2);
      return;
    }

    const padL = PAD_L;
    const padR = PAD_R;
    const padT = 8;
    const padB = 16;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath();
    for (let g = 0; g < 3; g++) {
      const y = padT + (plotH * g) / 2;
      ctx.moveTo(padL, y);
      ctx.lineTo(width - padR, y);
    }
    ctx.stroke();

    // Draw bottom-up when stacked so lower series sit under upper.
    for (let s = series.length - 1; s >= 0; s--) {
      const vals = series[s].values;
      if (vals.length < 2) continue;
      const color = series[s].color || "#888";
      ctx.beginPath();
      for (let i = 0; i < vals.length; i++) {
        const x = padL + (plotW * i) / Math.max(vals.length - 1, 1);
        const y = padT + plotH - (plotH * (vals[i] || 0)) / maxVal;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      if (props.fill || props.stack) {
        const lastX =
          padL + (plotW * (vals.length - 1)) / Math.max(vals.length - 1, 1);
        ctx.lineTo(lastX, padT + plotH);
        ctx.lineTo(padL, padT + plotH);
        ctx.closePath();
        // a lone area fades toward the floor; stacked ones stay solid so their bands read
        if (props.stack) {
          ctx.fillStyle = color;
        } else {
          const fade = ctx.createLinearGradient(0, padT, 0, padT + plotH);
          fade.addColorStop(0, color);
          fade.addColorStop(1, "transparent");
          ctx.fillStyle = fade;
        }
        ctx.globalAlpha = 0.35;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < vals.length; i++) {
        const x = padL + (plotW * i) / Math.max(vals.length - 1, 1);
        const y = padT + plotH - (plotH * (vals[i] || 0)) / maxVal;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    ctx.fillStyle = "#ccc";
    ctx.font = `14px ${skin.fontFamily}`;
    ctx.textAlign = "left";
    const topLabel = props.normalize
      ? "100%"
      : Math.round(maxVal).toLocaleString();
    ctx.fillText(topLabel, padL, 12);
  }, [
    series,
    width,
    height,
    emptyText,
    props.fill,
    props.stack,
    props.normalize,
  ]);

  const onHover = props.onHoverSample;
  const samples = series.reduce((most, s) => Math.max(most, s.values.length), 0);
  return e("canvas", {
    ref,
    onMouseMove: onHover
      ? (ev: any) => {
          if (samples < 2) return onHover(ev.nativeEvent, null);
          const rect = ev.currentTarget.getBoundingClientRect();
          const at = (ev.clientX - rect.left - PAD_L) / (width - PAD_L - PAD_R);
          onHover(ev.nativeEvent, Math.round(Math.min(1, Math.max(0, at)) * (samples - 1)));
        }
      : undefined,
    onMouseLeave: onHover ? (ev: any) => onHover(ev.nativeEvent, null) : undefined,
    style: {
      display: "block",
      width,
      height,
      border: "1px solid #333",
      background: "#111",
    },
  });
}
