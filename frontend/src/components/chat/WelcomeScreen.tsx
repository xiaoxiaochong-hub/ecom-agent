import { MessageCircle, Package, RefreshCw, Gift } from "lucide-react";

interface Props {
  onStart: () => void;
}

const quickActions = [
  { icon: Package, label: "查订单", prompt: "我想查询我的订单状态" },
  { icon: RefreshCw, label: "我要退货", prompt: "我要申请退货退款" },
  { icon: Gift, label: "推荐商品", prompt: "帮我推荐一些商品" },
];

export function WelcomeScreen({ onStart }: Props) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4">
      <div className="w-16 h-16 rounded-2xl bg-primary-500 flex items-center justify-center mb-4 shadow-lg shadow-primary-200">
        <MessageCircle size={30} className="text-white" />
      </div>
      <h1 className="text-xl font-bold text-surface-800 mb-1 font-display">
        你好，我是小夕
      </h1>
      <p className="text-sm text-surface-500 mb-6">
        你的电商智能客服助手，有什么可以帮你的？
      </p>

      <div className="flex gap-2 flex-wrap justify-center mb-8">
        {quickActions.map((action) => (
          <button
            key={action.label}
            onClick={onStart}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-surface-200
                       bg-white hover:bg-primary-50 hover:border-primary-200
                       text-sm text-surface-600 hover:text-primary-600
                       transition-all shadow-sm hover:shadow-md"
          >
            <action.icon size={16} />
            {action.label}
          </button>
        ))}
      </div>

      <button
        onClick={onStart}
        className="px-6 py-2.5 rounded-xl bg-primary-500 text-white text-sm font-medium
                   hover:bg-primary-600 active:bg-primary-700 transition-colors shadow-sm"
      >
        开始对话
      </button>
    </div>
  );
}
