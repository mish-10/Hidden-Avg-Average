import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { AthleteProfile, GrassrootsStory } from '../types';
import { EditorialImage } from './EditorialImage';

interface StoriesViewProps {
  stories: GrassrootsStory[];
  athletes: AthleteProfile[];
  selectedStory: GrassrootsStory | null;
  onSelectStory: (story: GrassrootsStory | null) => void;
  onFilterBySport: (sport: string) => void;
  onSelectAthlete: (athlete: AthleteProfile) => void;
}

export function StoriesView({
  stories,
  athletes,
  selectedStory,
  onSelectStory,
  onFilterBySport,
  onSelectAthlete,
}: StoriesViewProps) {
  if (selectedStory) {
    const matchedAthlete = athletes.find(
      (a) => a.name.toLowerCase() === selectedStory.featuredAthleteName.toLowerCase(),
    );

    return (
      <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <button
          type="button"
          onClick={() => onSelectStory(null)}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#4F433A] hover:text-[#9A3412] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Stories
        </button>

        <header className="space-y-4">
          <p className="text-xs text-[#9A3412] font-medium">
            {selectedStory.city}, {selectedStory.state} · {selectedStory.sport} ·{' '}
            {selectedStory.readTime}
          </p>
          <h1 className="font-editorial text-3xl sm:text-5xl text-[#1F1915] leading-[1.12]">
            {selectedStory.title}
          </h1>
          <p className="text-lg text-[#4F433A] leading-relaxed">{selectedStory.subtitle}</p>
        </header>

        <figure className="space-y-2.5">
          <EditorialImage
            src={selectedStory.imageUrl}
            alt={selectedStory.title}
            fallbackTitle={selectedStory.city}
            className="aspect-[16/10] rounded-xl"
          />
          <figcaption className="text-xs font-editorial italic text-[#76665A]">
            {selectedStory.caption}
          </figcaption>
        </figure>

        <div className="space-y-5 text-base text-[#362C25] leading-[1.8]">
          {selectedStory.body.map((paragraph, idx) => (
            <p
              key={idx}
              className={
                idx === 0
                  ? 'first-letter:text-5xl first-letter:font-editorial first-letter:font-semibold first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:leading-none first-letter:text-[#9A3412]'
                  : ''
              }
            >
              {paragraph}
            </p>
          ))}
        </div>

        <blockquote className="py-6 border-t border-b border-[#E6DCCB] font-editorial italic text-2xl text-[#1F1915] leading-relaxed">
          &ldquo;{selectedStory.pullQuote}&rdquo;
        </blockquote>

        {/* Editorial-to-action links */}
        <div className="bg-[#F3ECE0] border border-[#E6DCCB] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-wider text-[#76665A]">Take the next step</p>
            <p className="font-editorial text-xl text-[#1F1915]">
              Explore {selectedStory.sport} academies &amp; talent
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {matchedAthlete ? (
              <button
                type="button"
                onClick={() => onSelectAthlete(matchedAthlete)}
                className="px-4 py-2 text-xs font-semibold bg-white border border-[#D4C5AF] hover:border-[#C2410C] text-[#1F1915] rounded-lg cursor-pointer whitespace-nowrap"
              >
                View {matchedAthlete.name}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => onFilterBySport(selectedStory.sport)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#C2410C] hover:bg-[#9A3412] text-white rounded-lg cursor-pointer whitespace-nowrap"
            >
              {selectedStory.sport} Academies
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="space-y-2 max-w-2xl">
        <p className="text-xs font-medium tracking-wider uppercase text-[#9A3412]">
          Field Dispatches
        </p>
        <h1 className="font-editorial text-4xl text-[#1F1915]">
          Stories from Smaller Indian Cities
        </h1>
        <p className="text-sm text-[#4F433A] leading-relaxed">
          Editorial dispatches highlighting the coaches, parents, and young athletes shaping
          community sport beyond India&apos;s metros.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        {stories.map((story) => (
          <article key={story.id} className="space-y-4">
            <button
              type="button"
              onClick={() => onSelectStory(story)}
              className="block w-full text-left group cursor-pointer space-y-4"
            >
              <EditorialImage
                src={story.imageUrl}
                alt={story.title}
                fallbackTitle={story.city}
                className="aspect-[16/10] rounded-xl"
              />
              <div className="space-y-2">
                <p className="text-xs text-[#76665A]">
                  {story.city}, {story.state} · {story.sport} · {story.readTime}
                </p>
                <h2 className="font-editorial text-2xl text-[#1F1915] group-hover:text-[#9A3412] transition-colors leading-snug">
                  {story.title}
                </h2>
                <p className="text-sm text-[#4F433A] leading-relaxed">{story.excerpt}</p>
              </div>
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}
