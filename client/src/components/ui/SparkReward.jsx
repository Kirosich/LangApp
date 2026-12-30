// Original LangApp companion: a little spark, not a character from another app.
// Purely decorative, no layout jump or interactive obstruction.
import { useId } from 'react';
export default function SparkReward({ small = false }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <div aria-hidden="true" className={`spark-reward relative shrink-0 ${small ? 'size-12' : 'size-24 mx-auto'}`}>
      <svg viewBox="0 0 104 104" className="w-full h-full overflow-visible">
        <defs>
          <linearGradient id={`${id}-body`} x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#fde68a"/><stop offset=".46" stopColor="#fbbf24"/><stop offset="1" stopColor="#f59e0b"/>
          </linearGradient>
          <linearGradient id={`${id}-shine`} x1=".15" y1="0" x2=".9" y2="1">
            <stop stopColor="#fff" stopOpacity=".72"/><stop offset="1" stopColor="#fff" stopOpacity="0"/>
          </linearGradient>
        </defs>
        <g className="spark-reward-rays" fill="none" strokeLinecap="round" strokeWidth="3.8">
          <path d="M52 8v7 M52 89v7 M8 52h7 M89 52h7" stroke="#fbbf24"/>
          <path d="M20 20l5 5 M79 79l5 5 M20 84l5-5 M79 25l5-5" stroke="#a78bfa"/>
        </g>
        <g className="spark-reward-body">
          <path d="M52 17C61 28 64 37 76 39C88 42 89 51 78 59C68 66 64 74 62 84C60 94 49 93 43 83C38 73 31 67 20 63C9 59 12 46 25 42C37 38 41 30 45 20C47 15 50 14 52 17Z" fill={`url(#${id}-body)`} stroke="#f59e0b" strokeWidth="1.3"/>
          <path d="M49 24C46 36 38 42 29 45C22 47 20 51 22 53C29 49 42 51 49 43C55 37 56 28 49 24Z" fill={`url(#${id}-shine)`}/>
          <ellipse cx="41.5" cy="53.5" rx="3.6" ry="4.7" fill="#422006"/>
          <ellipse cx="62" cy="53.5" rx="3.6" ry="4.7" fill="#422006"/>
          <path d="M46 63q6 7 12 0" fill="none" stroke="#422006" strokeWidth="2.8" strokeLinecap="round"/>
          <circle cx="33" cy="60" r="3.5" fill="#fb7185" opacity=".5"/><circle cx="70" cy="60" r="3.5" fill="#fb7185" opacity=".5"/>
        </g>
        <g className="spark-reward-flecks"><circle cx="18" cy="35" r="2.7" fill="#c4b5fd"/><circle cx="85" cy="68" r="3" fill="#a7f3d0"/><path d="M78 12l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#fde68a"/></g>
      </svg>
    </div>
  );
}
