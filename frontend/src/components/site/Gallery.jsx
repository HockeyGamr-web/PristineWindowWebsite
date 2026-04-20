const IMAGES = [
  {
    url: "https://images.pexels.com/photos/31435403/pexels-photo-31435403.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
    alt: "Hand cleaning window with squeegee outdoors",
    span: "md:col-span-6 md:row-span-2",
  },
  {
    url: "https://images.unsplash.com/photo-1775654063422-54e0a71578ad?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMjd8MHwxfHNlYXJjaHwzfHxwcm9mZXNzaW9uYWwlMjB3aW5kb3clMjBjbGVhbmluZyUyMHNxdWVlZ2VlfGVufDB8fHx8MTc3NjY2NjQzMnww&ixlib=rb-4.1.0&q=85",
    alt: "Professional cleaning tall windows",
    span: "md:col-span-3",
  },
  {
    url: "https://images.unsplash.com/photo-1759355787121-eaef014a501d?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjY2NzF8MHwxfHNlYXJjaHwxfHxjbGVhbiUyMG1vZGVybiUyMGhvdXNlJTIwZXh0ZXJpb3IlMjBicmlnaHQlMjBzdW5saWdodHxlbnwwfHx8fDE3NzY2NjY0MzJ8MA&ixlib=rb-4.1.0&q=85",
    alt: "Bright home exterior after wash",
    span: "md:col-span-3",
  },
  {
    url: "https://images.pexels.com/photos/634007/pexels-photo-634007.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
    alt: "Cleaning large glass pane indoors",
    span: "md:col-span-3",
  },
  {
    url: "https://images.unsplash.com/photo-1771371097061-3befd4b71b59?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NTYxOTJ8MHwxfHNlYXJjaHwzfHxtb2Rlcm4lMjBicmlnaHQlMjBsaXZpbmclMjByb29tJTIwbGFyZ2UlMjB3aW5kb3dzfGVufDB8fHx8MTc3NjY2NjQ0Mnww&ixlib=rb-4.1.0&q=85",
    alt: "Bright living room with clean windows",
    span: "md:col-span-3",
  },
];

export default function Gallery() {
  return (
    <section id="gallery" data-testid="gallery-section" className="py-24 md:py-32 bg-brand-50/50">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-12 reveal">
          <div>
            <div className="text-sm uppercase tracking-[0.2em] font-semibold text-brand-600">
              Our work
            </div>
            <h2 className="mt-3 font-heading text-3xl md:text-4xl lg:text-5xl font-black tracking-tight text-slate-900">
              Real homes. Real shine.
            </h2>
          </div>
          <p className="md:max-w-sm text-slate-600 leading-relaxed">
            Every window we touch is hand-finished. Here's a glimpse of our recent
            work around White Rock and Los Alamos.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-12 md:auto-rows-[200px] gap-4 reveal">
          {IMAGES.map((img, i) => (
            <div
              key={i}
              data-testid={`gallery-image-${i}`}
              className={`relative overflow-hidden rounded-3xl group bg-slate-100 ${img.span}`}
            >
              <img
                src={img.url}
                alt={img.alt}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
