export function CategoryFilter({ categories, selectedCategoryId, onSelect }) {
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => onSelect(null)}
        className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${
          !selectedCategoryId
            ? 'bg-[#A78BFA] text-[#090B12] border-[#A78BFA] font-semibold'
            : 'bg-[#171B29] text-slate-300 border-white/[0.08] hover:border-white/20 hover:text-white'
        }`}
      >
        All Categories
      </button>

      {categories.map((cat) => {
        const active = selectedCategoryId === cat.id;
        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelect(cat.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${
              active
                ? 'bg-[#A78BFA] text-[#090B12] border-[#A78BFA] font-semibold'
                : 'bg-[#171B29] text-slate-300 border-white/[0.08] hover:border-white/20 hover:text-white'
            }`}
          >
            {cat.name}
          </button>
        );
      })}
    </div>
  );
}
