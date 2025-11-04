import React from 'react';

interface ChartCardProps {
  title: string;
  children: React.ReactNode;
  icon: React.ReactNode;
  layout?: 'default' | 'icon-top';
}

const ChartCard: React.FC<ChartCardProps> = ({ title, children, icon, layout = 'default' }) => {
  if (layout === 'icon-top') {
    return (
        <div 
          className="group relative bg-surface border border-black/5 p-6 rounded-2xl shadow-premium flex flex-col items-center text-center flex-1 min-w-[200px] h-full transition-[transform,box-shadow] duration-300 ease-out hover:shadow-premium-hover hover:scale-[1.02] overflow-hidden"
        >
          <div className="sheen-effect"></div>
          <div className="bg-primary/10 text-primary p-3 rounded-full mb-4 transition-all duration-300 group-hover:bg-primary group-hover:text-white group-hover:scale-110 chart-card-icon">
            {icon}
          </div>
          <h3 className="font-display text-lg font-bold text-text-subtitle mb-2 chart-card-title">{title}</h3>
          <div className="text-text-body/80 text-base leading-relaxed">
            {children}
          </div>
        </div>
    );
  }
    
  return (
    <div 
      className="group relative bg-surface border border-black/5 p-6 rounded-2xl shadow-premium flex-1 min-w-[200px] h-full transition-[transform,box-shadow] duration-300 ease-out hover:shadow-premium-hover hover:scale-[1.02] overflow-hidden"
    >
      <div className="sheen-effect"></div>
      <div className="flex items-center mb-4">
        <div className="bg-primary/10 text-primary p-3 rounded-full mr-4 transition-all duration-300 group-hover:bg-primary group-hover:text-white group-hover:scale-110 chart-card-icon">
          {icon}
        </div>
        <h3 className="font-display text-lg font-bold text-text-subtitle chart-card-title">{title}</h3>
      </div>
      <div className="text-text-body/80 text-base leading-relaxed">
        {children}
      </div>
    </div>
  );
};

export default ChartCard;