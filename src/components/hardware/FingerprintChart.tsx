import { useEffect, useRef } from 'react';
import { GROVER_REF, TOTAL_MINUTES } from '../../data/groverDataset';
import { copy, type Lang } from '../../data/triageCases';

interface Props {
  data: readonly number[];
  progress: number;
  outside: boolean;
  lang: Lang;
}

export default function FingerprintChart({ data, progress, outside, lang }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext('2d');
    if (!element || !ctx) return;
    const chart = element;
    const context = ctx;

    function draw() {
      const { width, height } = chart.getBoundingClientRect();
      if (!width || !height) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      chart.width = Math.round(width * ratio);
      chart.height = Math.round(height * ratio);
      context.scale(ratio, ratio);
      const left = 36;
      const top = 12;
      const plotWidth = width - left - 16;
      const plotHeight = height - top - 28;
      const x = (fraction: number) => left + plotWidth * fraction;
      const y = (hits: number) => top + plotHeight * (1 - hits / 450);
      const format = new Intl.NumberFormat(lang === 'bn' ? 'bn-BD' : 'en');
      context.font = '12px sans-serif';
      context.fillStyle = '#526259';

      for (const value of [0, 100, 200, 300, 400]) {
        context.beginPath();
        context.strokeStyle = '#dbe1d8';
        context.moveTo(left, y(value));
        context.lineTo(x(1), y(value));
        context.stroke();
        context.fillText(format.format(value), 0, y(value) + 4);
      }

      context.textAlign = 'center';
      for (const minute of [0, 15, 30, 45, 60]) {
        context.fillText(format.format(minute), x(minute / TOTAL_MINUTES), height - 4);
      }

      function plot(values: readonly number[], end: number, color: string, dashed: boolean) {
        context.beginPath();
        context.strokeStyle = color;
        context.lineWidth = dashed ? 1.7 : 2.6;
        context.setLineDash(dashed ? [5, 4] : []);
        context.lineJoin = 'round';
        const last = end * (values.length - 1);
        context.moveTo(x(0), y(values[0]));
        for (let index = 1; index <= Math.floor(last); index++) {
          context.lineTo(x(index / (values.length - 1)), y(values[index]));
        }
        const floor = Math.floor(last);
        if (last > floor) context.lineTo(x(end), y(values[floor] + (last - floor) * (values[floor + 1] - values[floor])));
        context.stroke();
      }

      plot(GROVER_REF, 1, '#687970', true);
      plot(data, progress, outside ? '#a53c2b' : '#26734e', false);
      if (progress < 1) {
        context.beginPath();
        context.moveTo(x(progress), top);
        context.lineTo(x(progress), top + plotHeight);
        context.strokeStyle = '#85958a';
        context.lineWidth = 1;
        context.stroke();
      }
    }

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(chart);
    return () => observer.disconnect();
  }, [data, progress, outside, lang]);

  return <canvas className="fingerprint" ref={canvas} role="img" aria-label={outside
    ? copy('Optical hits over time. The sample has a much smaller early peak than the reference.', 'সময়ের সঙ্গে সেন্সরের গণনা। রেফারেন্সের তুলনায় নমুনার শুরুর শিখর অনেক কম।')[lang]
    : copy('Optical hits over time. The sample and reference both show a sharp early peak.', 'সময়ের সঙ্গে সেন্সরের গণনা। নমুনা ও রেফারেন্স উভয় ক্ষেত্রেই শুরুতে উচ্চ শিখর দেখা যায়।')[lang]} />;
}
