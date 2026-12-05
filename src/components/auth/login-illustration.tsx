export function LoginIllustration() {
  return (
    <div className="relative flex w-full max-w-[320px] items-center justify-center">
      <style>{`
        @keyframes etFloatSlow {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-5px); }
        }
        @keyframes etFloatSoft {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(5px); }
        }
        @keyframes etRobotBob {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-2.5px); }
        }
        @keyframes etBlink {
          0%, 44%, 48%, 92%, 96%, 100% { transform: scaleY(1); }
          46%, 94% { transform: scaleY(0.12); }
        }
        @keyframes etMouthTalk {
          0%, 100% { transform: scaleY(0.45); }
          20% { transform: scaleY(1.1); }
          40% { transform: scaleY(0.5); }
          60% { transform: scaleY(1.25); }
          80% { transform: scaleY(0.6); }
        }
        @keyframes etTypeLeft {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          35% { transform: translateY(3px) rotate(6deg); }
          70% { transform: translateY(-1px) rotate(-3deg); }
        }
        @keyframes etTypeRight {
          0%, 100% { transform: translateY(2px) rotate(-4deg); }
          45% { transform: translateY(-2px) rotate(5deg); }
          80% { transform: translateY(3px) rotate(-6deg); }
        }
        @keyframes etCursorBlink {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0; }
        }
        @keyframes etTypingBar {
          0% { width: 12px; }
          45% { width: 68px; }
          75% { width: 68px; }
          100% { width: 12px; }
        }
        @keyframes etCursorSlide {
          0% { transform: translateX(0px); }
          45% { transform: translateX(56px); }
          75% { transform: translateX(56px); }
          100% { transform: translateX(0px); }
        }
        @keyframes etOptionPulse1 {
          0%, 28%, 100% { opacity: 0.28; }
          8%, 22% { opacity: 1; }
        }
        @keyframes etOptionPulse2 {
          0%, 30%, 66%, 100% { opacity: 0.28; }
          36%, 58% { opacity: 1; }
        }
        @keyframes etOptionPulse3 {
          0%, 64%, 100% { opacity: 0.28; }
          72%, 92% { opacity: 1; }
        }
        @keyframes etAntennaPulse {
          0%, 100% { transform: scale(1); opacity: 0.9; }
          50% { transform: scale(1.3); opacity: 1; }
        }
        @keyframes etKeyTap {
          0%, 100% { opacity: 0; transform: translateY(0px); }
          30% { opacity: 0.95; transform: translateY(-3px); }
          60% { opacity: 0; transform: translateY(-6px); }
        }
        @keyframes etBubbleMsg1 {
          0%, 30% { opacity: 1; }
          34%, 96% { opacity: 0; }
          100% { opacity: 1; }
        }
        @keyframes etBubbleMsg2 {
          0%, 32% { opacity: 0; }
          36%, 63% { opacity: 1; }
          67%, 100% { opacity: 0; }
        }
        @keyframes etBubbleMsg3 {
          0%, 65% { opacity: 0; }
          69%, 95% { opacity: 1; }
          99%, 100% { opacity: 0; }
        }
        .et-float-slow {
          animation: etFloatSlow 3.4s ease-in-out infinite;
        }
        .et-float-soft {
          animation: etFloatSoft 4s ease-in-out infinite;
        }
        .et-robot-bob {
          animation: etRobotBob 2.2s ease-in-out infinite;
        }
        .et-eye-blink {
          transform-box: fill-box;
          transform-origin: center;
          animation: etBlink 4.2s ease-in-out infinite;
        }
        .et-mouth-talk {
          transform-box: fill-box;
          transform-origin: center;
          animation: etMouthTalk 0.9s ease-in-out infinite;
        }
        .et-type-left {
          transform-box: fill-box;
          transform-origin: top center;
          animation: etTypeLeft 0.45s ease-in-out infinite;
        }
        .et-type-right {
          transform-box: fill-box;
          transform-origin: top center;
          animation: etTypeRight 0.45s ease-in-out infinite;
        }
        .et-cursor-blink {
          animation: etCursorBlink 0.8s steps(1) infinite;
        }
        .et-typing-bar {
          animation: etTypingBar 4.5s ease-in-out infinite;
        }
        .et-cursor-slide {
          animation: etCursorSlide 4.5s ease-in-out infinite;
        }
        .et-opt-1 {
          animation: etOptionPulse1 6s ease-in-out infinite;
        }
        .et-opt-2 {
          animation: etOptionPulse2 6s ease-in-out infinite;
        }
        .et-opt-3 {
          animation: etOptionPulse3 6s ease-in-out infinite;
        }
        .et-antenna {
          transform-box: fill-box;
          transform-origin: center;
          animation: etAntennaPulse 1.6s ease-in-out infinite;
        }
        .et-key-tap-1 {
          animation: etKeyTap 0.9s ease-out infinite;
        }
        .et-key-tap-2 {
          animation: etKeyTap 0.9s ease-out 0.45s infinite;
        }
        .et-msg-1 {
          animation: etBubbleMsg1 9s ease-in-out infinite;
        }
        .et-msg-2 {
          animation: etBubbleMsg2 9s ease-in-out infinite;
        }
        .et-msg-3 {
          animation: etBubbleMsg3 9s ease-in-out infinite;
        }
      `}</style>

      <svg
        viewBox="0 0 360 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-auto w-full overflow-visible"
        aria-label="Ilustrasi robot EduTest sedang mengetik dan berbicara di depan komputer"
      >
        {/* Soft organic backdrop blob */}
        <path
          d="M54 148C42 92 88 42 152 38C214 34 284 56 306 114C326 166 298 242 238 258C178 274 68 214 54 148Z"
          fill="#eaf0f4"
        />

        {/* Floating background dots */}
        <circle cx="80" cy="56" r="11" fill="#d7e5f0" className="et-float-soft" />
        <circle cx="298" cy="206" r="10" fill="#d7e5f0" className="et-float-slow" />
        <circle cx="232" cy="50" r="6" fill="#e5edf3" />
        <circle cx="48" cy="210" r="8" fill="#e5edf3" />

        {/* Speech Bubble Robot di Kiri Atas (tidak terpotong, wrapper posisi terpisah dari animasi) */}
        <g transform="translate(18 76)">
          <g className="et-float-slow">
            <rect
              x="0"
              y="0"
              width="108"
              height="36"
              rx="14"
              fill="#174a78"
            />
            <polygon points="56,35 68,35 66,46" fill="#174a78" />
            <circle cx="15" cy="18" r="4" fill="#4f8fc9" className="et-antenna" />

            <text
              x="25"
              y="22"
              fill="#ffffff"
              fontSize="11"
              fontWeight="600"
              fontFamily="system-ui, -apple-system, sans-serif"
              className="et-msg-1"
            >
              Siap ujian?
            </text>
            <text
              x="25"
              y="22"
              fill="#ffffff"
              fontSize="11"
              fontWeight="600"
              fontFamily="system-ui, -apple-system, sans-serif"
              className="et-msg-2"
            >
              Ayo masuk!
            </text>
            <text
              x="25"
              y="22"
              fill="#ffffff"
              fontSize="11"
              fontWeight="600"
              fontFamily="system-ui, -apple-system, sans-serif"
              className="et-msg-3"
            >
              Semangat!
            </text>
          </g>
        </g>

        {/* Floating exam verified badge di Kanan Atas */}
        <g transform="translate(248 44)">
          <g className="et-float-slow">
            <rect x="0" y="0" width="54" height="38" rx="10" fill="#174a78" />
            <path
              d="M13 15H39M13 23H29"
              stroke="#ffffff"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle cx="46" cy="7" r="7.5" fill="#4f8fc9" />
            <path
              d="M42.8 7.1L45.1 9.4L49.4 5"
              stroke="#ffffff"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </g>

        {/* Desk surface */}
        <rect x="46" y="220" width="268" height="10" rx="5" fill="#174a78" />
        <rect x="82" y="230" width="196" height="6" rx="3" fill="#cbd8e3" />

        {/* Monitor / CBT Terminal */}
        <rect x="116" y="84" width="156" height="108" rx="12" fill="#174a78" />
        <rect x="125" y="93" width="138" height="86" rx="7" fill="#ffffff" />

        {/* Monitor Stand */}
        <rect x="182" y="192" width="24" height="22" fill="#11375a" />
        <rect x="162" y="212" width="64" height="8" rx="4" fill="#11375a" />

        {/* Screen Header & Live Typing Bar */}
        <rect x="135" y="103" width="58" height="7" rx="3.5" fill="#174a78" />
        <rect x="220" y="103" width="32" height="7" rx="3.5" fill="#d7e5f0" />

        {/* Active typing input bar on screen */}
        <rect x="135" y="116" width="116" height="12" rx="4" fill="#eaf0f4" />
        <rect
          x="140"
          y="120"
          height="4"
          rx="2"
          fill="#4f8fc9"
          className="et-typing-bar"
        />
        <rect
          x="153"
          y="118.5"
          width="2"
          height="7"
          rx="1"
          fill="#174a78"
          className="et-cursor-slide et-cursor-blink"
        />

        {/* Cycling Exam Options (A, B, C) */}
        <g className="et-opt-1">
          <circle cx="141" cy="140" r="4.5" fill="#174a78" />
          <circle cx="141" cy="140" r="1.8" fill="#ffffff" />
          <rect x="151" y="137" width="76" height="6" rx="3" fill="#4f8fc9" />
        </g>

        <g className="et-opt-2">
          <circle cx="141" cy="154" r="4.5" fill="#174a78" />
          <circle cx="141" cy="154" r="1.8" fill="#ffffff" />
          <rect x="151" y="151" width="88" height="6" rx="3" fill="#4f8fc9" />
        </g>

        <g className="et-opt-3">
          <circle cx="141" cy="168" r="4.5" fill="#174a78" />
          <circle cx="141" cy="168" r="1.8" fill="#ffffff" />
          <rect x="151" y="165" width="66" height="6" rx="3" fill="#4f8fc9" />
        </g>

        {/* Keyboard on desk in front of robot & monitor */}
        <rect x="114" y="213" width="64" height="7" rx="3" fill="#1c232a" />
        <rect x="120" y="214.5" width="52" height="2" rx="1" fill="#4f8fc9" />

        {/* Subtle keystroke tap sparkles */}
        <circle cx="132" cy="206" r="2" fill="#4f8fc9" className="et-key-tap-1" />
        <circle cx="156" cy="206" r="2" fill="#174a78" className="et-key-tap-2" />

        {/* Living EduTest Mini Robot Mascot */}
        <g className="et-robot-bob">
          {/* Antenna */}
          <line
            x1="88"
            y1="138"
            x2="88"
            y2="148"
            stroke="#174a78"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="88" cy="135" r="4.5" fill="#4f8fc9" className="et-antenna" />

          {/* Robot Head */}
          <rect x="64" y="147" width="48" height="34" rx="11" fill="#174a78" />
          {/* Visor Screen */}
          <rect x="70" y="153" width="36" height="20" rx="6" fill="#0f3456" />
          {/* Blinking Eyes */}
          <ellipse
            cx="81"
            cy="161"
            rx="3"
            ry="3.6"
            fill="#ffffff"
            className="et-eye-blink"
          />
          <ellipse
            cx="95"
            cy="161"
            rx="3"
            ry="3.6"
            fill="#ffffff"
            className="et-eye-blink"
          />
          {/* Talking mouth */}
          <rect
            x="83.5"
            y="166.5"
            width="9"
            height="4"
            rx="2"
            fill="#6da8dc"
            className="et-mouth-talk"
          />

          {/* Robot Torso */}
          <rect x="68" y="183" width="40" height="37" rx="10" fill="#4f8fc9" />
          <rect x="77" y="191" width="22" height="14" rx="4" fill="#ffffff" />
          <circle cx="88" cy="198" r="3" fill="#174a78" className="et-antenna" />

          {/* Left Typing Arm */}
          <g className="et-type-left">
            <path
              d="M72 192C60 198 62 212 78 214L118 214"
              stroke="#174a78"
              strokeWidth="7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="120" cy="214" r="4.5" fill="#11375a" />
          </g>

          {/* Right Typing Arm */}
          <g className="et-type-right">
            <path
              d="M104 191C114 197 120 207 138 214"
              stroke="#174a78"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <circle cx="140" cy="214" r="4.5" fill="#11375a" />
          </g>
        </g>

        {/* Books stack on right */}
        <rect x="254" y="200" width="38" height="10" rx="3" fill="#4f8fc9" />
        <rect x="250" y="210" width="42" height="10" rx="3" fill="#1c232a" />

        {/* Graduation Cap floating gently di kanan (wrapper posisi terpisah dari animasi) */}
        <g transform="translate(260 154)">
          <g className="et-float-soft">
            <g transform="rotate(8)">
              <polygon points="20,4 40,13 20,22 0,13" fill="#174a78" />
              <path
                d="M9 17V25C9 25 14 29 20 29C26 29 31 25 31 25V17"
                fill="#11375a"
              />
              <line
                x1="36"
                y1="15"
                x2="36"
                y2="27"
                stroke="#4f8fc9"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <circle cx="36" cy="28" r="2.5" fill="#4f8fc9" />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}
