import { cn } from "@/lib/utils";

export function ShopPilotLogo({
  className,
  showText = true,
  inverted = false,
}: {
  className?: string;
  showText?: boolean;
  inverted?: boolean;
}) {
  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width="34"
        height="34"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="36"
          height="36"
          rx="8"
          fill={inverted ? "#2C3B32" : "#19251F"}
          stroke={inverted ? "#527464" : "#2C3B32"}
          strokeWidth="1.2"
        />
        {/* Minimal Architectural Storefront Awning */}
        <path
          d="M8.5 14.5L11.2 9.5H24.8L27.5 14.5"
          stroke="#D9D7CC"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M8.5 14.5C8.5 16.1 9.8 17.2 11.4 17.2C13 17.2 14.2 16.1 14.2 14.5C14.2 16.1 15.6 17.2 17.9 17.2C20.2 17.2 21.8 16.1 21.8 14.5C21.8 16.1 23 17.2 24.6 17.2C26.2 17.2 27.5 16.1 27.5 14.5"
          stroke="#F4F1E9"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {/* Connected Intelligence Nodes + Restrained Upward Motif */}
        <path
          d="M11 25.5L16.5 21.5L20.5 23.5L26 17.8"
          stroke="#B58B64"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M22.8 17.8H26V21"
          stroke="#B58B64"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="11" cy="25.5" r="2" fill="#F4F1E9" />
        <circle cx="16.5" cy="21.5" r="2" fill="#527464" />
        <circle cx="20.5" cy="23.5" r="2" fill="#B58B64" />
      </svg>
      {showText && (
        <div className="flex flex-col leading-none">
          <span
            className={cn(
              "font-editorial text-[20px] leading-none tracking-[-0.015em]",
              inverted ? "text-[#F4F1E9]" : "text-[#19251F] dark:text-[#F4F1E9]",
            )}
          >
            ShopPilot <span className={inverted ? "text-[#B58B64]" : "text-[#527464]"}>AI</span>
          </span>
          <span
            className={cn(
              "mt-1 text-[10px] font-medium uppercase tracking-[0.08em]",
              inverted ? "text-[#A6B2A9]" : "text-[#68736B] dark:text-[#A6B2A9]",
            )}
          >
            Retail Intelligence
          </span>
        </div>
      )}
    </div>
  );
}
