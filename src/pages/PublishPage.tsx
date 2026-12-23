import {
  AlertCircle,
  Check,
  ChevronDown,
  Lock,
  PackageCheck,
  Plus,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useMemo, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PostCard } from '../components/PostCard';
import {
  CATEGORY_EMOJIS,
  ITEM_CATEGORIES,
  SUGGESTED_ATTRIBUTES,
  SUGGESTED_COLORS,
} from '../data/constants';
import { CAMPUS_LOCATION_MAP, CAMPUS_LOCATIONS } from '../data/locations';
import { RARE_MARK_WORDS } from '../domain/matching';
import {
  MAX_ATTRIBUTE_TAGS,
  buildPostFromDraft,
  buildPreviewPost,
  normalizeAttributeTag,
  parseAcceptedAnswers,
  validatePublishDraft,
  type PublishDraft,
  type PublishErrors,
  type PublishFieldKey,
} from '../domain/publish';
import type { ItemCategory, PostKind } from '../domain/types';
import { EN } from '../i18n/en';
import { usePostStore } from '../store/postStore';
import { fromDateTimeLocalValue, toDateTimeLocalValue } from '../utils/formatTime';

const VALID_LOCATION_IDS = new Set(CAMPUS_LOCATIONS.map((loc) => loc.id));
const RARE_MARK_SET = new Set<string>(RARE_MARK_WORDS);
const COMMON_TAG_OPTIONS = SUGGESTED_ATTRIBUTES.filter((tag) => !RARE_MARK_SET.has(tag));
const RARE_TAG_OPTIONS = SUGGESTED_ATTRIBUTES.filter((tag) => RARE_MARK_SET.has(tag));

const FIELD_ORDER: readonly PublishFieldKey[] = [
  'title',
  'description',
  'color',
  'brand',
  'attributes',
  'locationId',
  'eventTime',
  'hiddenDetail',
  'question',
  'acceptedAnswersInput',
  'handoverInfo',
];

function createInitialDraft(now: number): PublishDraft {
  return {
    kind: 'lost',
    category: 'umbrella',
    title: '',
    description: '',
    color: '',
    brand: '',
    attributes: [],
    locationId: CAMPUS_LOCATIONS[0]?.id ?? '',
    eventTime: now,
    photoEmoji: CATEGORY_EMOJIS.umbrella,
    hiddenDetail: '',
    question: '',
    acceptedAnswersInput: '',
    handoverInfo: '',
  };
}

export function PublishPage() {
  const navigate = useNavigate();
  const addPost = usePostStore((state) => state.addPost);

  const [initialNow] = useState(() => Date.now());
  const [draft, setDraft] = useState<PublishDraft>(() => createInitialDraft(initialNow));
  const [timeInput, setTimeInput] = useState(() => toDateTimeLocalValue(initialNow));
  const [customTag, setCustomTag] = useState('');
  const [touched, setTouched] = useState<Partial<Record<PublishFieldKey, boolean>>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const validation = useMemo(
    () => validatePublishDraft(draft, VALID_LOCATION_IDS, Date.now()),
    [draft],
  );

  const visibleErrors: PublishErrors = useMemo(() => {
    if (submitAttempted) return validation.errors;
    const filtered: PublishErrors = {};
    for (const key of FIELD_ORDER) {
      if (touched[key] && validation.errors[key]) {
        filtered[key] = validation.errors[key];
      }
    }
    return filtered;
  }, [submitAttempted, touched, validation.errors]);

  // Privacy isolation: preview builder only receives public fields and outputs PublicPost.
  const previewPost = useMemo(
    () =>
      buildPreviewPost(
        {
          kind: draft.kind,
          category: draft.category,
          title: draft.title,
          description: draft.description,
          color: draft.color,
          brand: draft.brand,
          attributes: draft.attributes,
          locationId: draft.locationId,
          eventTime: draft.eventTime,
          photoEmoji: draft.photoEmoji,
        },
        initialNow,
        EN.publish.previewFallbackTitle,
        EN.publish.previewFallbackDescription,
      ),
    [
      draft.kind,
      draft.category,
      draft.title,
      draft.description,
      draft.color,
      draft.brand,
      draft.attributes,
      draft.locationId,
      draft.eventTime,
      draft.photoEmoji,
      initialNow,
    ],
  );

  const parsedAnswers = useMemo(
    () => parseAcceptedAnswers(draft.acceptedAnswersInput),
    [draft.acceptedAnswersInput],
  );

  const markTouched = (field: PublishFieldKey) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  };

  const handleKindChange = (kind: PostKind) => {
    setDraft((prev) => ({ ...prev, kind }));
  };

  const handleCategoryChange = (category: ItemCategory) => {
    setDraft((prev) => ({
      ...prev,
      category,
      photoEmoji: CATEGORY_EMOJIS[category],
    }));
  };

  const handleToggleTag = (tag: string) => {
    markTouched('attributes');
    setDraft((prev) => {
      const exists = prev.attributes.includes(tag);
      if (exists) {
        return { ...prev, attributes: prev.attributes.filter((t) => t !== tag) };
      }
      if (prev.attributes.length >= MAX_ATTRIBUTE_TAGS) return prev;
      return { ...prev, attributes: [...prev.attributes, tag] };
    });
  };

  const handleAddCustomTag = () => {
    const normalized = normalizeAttributeTag(customTag);
    if (normalized.length === 0) return;
    markTouched('attributes');
    setDraft((prev) => {
      if (prev.attributes.includes(normalized) || prev.attributes.length >= MAX_ATTRIBUTE_TAGS) {
        return prev;
      }
      return { ...prev, attributes: [...prev.attributes, normalized] };
    });
    setCustomTag('');
  };

  const handleCustomTagKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleAddCustomTag();
    }
  };

  const handleTimeChange = (value: string) => {
    setTimeInput(value);
    markTouched('eventTime');
    setDraft((prev) => ({ ...prev, eventTime: fromDateTimeLocalValue(value) }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitAttempted(true);

    const now = Date.now();
    const check = validatePublishDraft(draft, VALID_LOCATION_IDS, now);
    if (!check.valid) {
      const firstInvalid = FIELD_ORDER.find((field) => Boolean(check.errors[field]));
      if (firstInvalid) {
        const el = document.getElementById(`publish-${firstInvalid}`);
        el?.focus();
      }
      return;
    }

    const id = `post-${now}-${Math.random().toString(36).slice(2, 7)}`;
    const newPost = buildPostFromDraft(draft, id, now);
    addPost(newPost);
    navigate(`/post/${newPost.id}`, { state: { justPublished: true } });
  };

  const inputClass = (field: PublishFieldKey) =>
    `h-10 w-full rounded-control border bg-surface-card px-3 text-body text-ink-primary placeholder:text-ink-muted transition-colors duration-fast ${
      visibleErrors[field] ? 'border-danger' : 'border-line-input'
    }`;

  const textareaClass = (field: PublishFieldKey) =>
    `w-full rounded-control border bg-surface-card p-3 text-body text-ink-primary placeholder:text-ink-muted transition-colors duration-fast ${
      visibleErrors[field] ? 'border-danger' : 'border-line-input'
    }`;

  const locationName = CAMPUS_LOCATION_MAP[draft.locationId]?.name ?? EN.home.feed.unknownLocation;

  const hasSubmitErrors = submitAttempted && !validation.valid;

  return (
    <div className="pt-8">
      <section className="border-b border-line pb-6">
        <h1 className="text-page-title text-ink-primary">{EN.publish.pageTitle}</h1>
        <p className="mt-1 text-body text-ink-secondary">{EN.publish.subtitle}</p>
      </section>

      <div className="mt-6 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          {hasSubmitErrors && (
            <div
              role="alert"
              className="flex items-center gap-3 rounded-card border border-danger bg-danger-tint px-4 py-3 text-body text-danger"
            >
              <AlertCircle size={18} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
              <span>{EN.publish.errorBanner}</span>
            </div>
          )}

          {/* Kind selector: Lost vs Found (flat on canvas to avoid card nesting) */}
          <fieldset>
            <legend className="mb-3 text-caption font-medium text-ink-secondary">
              {EN.publish.kindLabel}
            </legend>
            <div
              role="radiogroup"
              aria-label={EN.publish.kindLabel}
              className="grid grid-cols-1 gap-3 sm:grid-cols-2"
            >
              <button
                type="button"
                role="radio"
                aria-checked={draft.kind === 'lost'}
                onClick={() => handleKindChange('lost')}
                className={`flex items-start gap-3 rounded-control border p-4 text-left transition-colors duration-fast ${
                  draft.kind === 'lost'
                    ? 'border-primary bg-primary-tint'
                    : 'border-line bg-surface-card hover:border-line-strong'
                }`}
              >
                <span
                  className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-control ${
                    draft.kind === 'lost'
                      ? 'bg-primary text-white'
                      : 'bg-surface-subtle text-ink-secondary'
                  }`}
                >
                  <Search size={16} strokeWidth={1.5} aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-card-title text-ink-primary">
                    {EN.publish.kindLostTitle}
                  </span>
                  <span className="mt-1 block text-caption text-ink-secondary">
                    {EN.publish.kindLostHint}
                  </span>
                </span>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={draft.kind === 'found'}
                onClick={() => handleKindChange('found')}
                className={`flex items-start gap-3 rounded-control border p-4 text-left transition-colors duration-fast ${
                  draft.kind === 'found'
                    ? 'border-primary bg-primary-tint'
                    : 'border-line bg-surface-card hover:border-line-strong'
                }`}
              >
                <span
                  className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-control ${
                    draft.kind === 'found'
                      ? 'bg-primary text-white'
                      : 'bg-surface-subtle text-ink-secondary'
                  }`}
                >
                  <PackageCheck size={16} strokeWidth={1.5} aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-card-title text-ink-primary">
                    {EN.publish.kindFoundTitle}
                  </span>
                  <span className="mt-1 block text-caption text-ink-secondary">
                    {EN.publish.kindFoundHint}
                  </span>
                </span>
              </button>
            </div>
          </fieldset>

          {/* Public structured fields */}
          <section className="rounded-card border border-line bg-surface-card p-6 shadow-card">
            <h2 className="text-section-title text-ink-primary">{EN.publish.publicSectionTitle}</h2>
            <p className="mt-1 text-caption text-ink-secondary">{EN.publish.publicSectionHint}</p>

            <div className="mt-6 space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="publish-category"
                    className="mb-2 block text-caption font-medium text-ink-secondary"
                  >
                    {EN.publish.categoryLabel}
                  </label>
                  <div className="relative">
                    <select
                      id="publish-category"
                      value={draft.category}
                      onChange={(e) => handleCategoryChange(e.target.value as ItemCategory)}
                      className="h-10 w-full appearance-none rounded-control border border-line-input bg-surface-card pl-3 pr-9 text-body text-ink-primary transition-colors duration-fast"
                    >
                      {ITEM_CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                          {CATEGORY_EMOJIS[category]} {EN.categories[category]}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={16}
                      strokeWidth={1.5}
                      aria-hidden="true"
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="publish-locationId"
                    className="mb-2 block text-caption font-medium text-ink-secondary"
                  >
                    {EN.publish.locationLabel}
                  </label>
                  <div className="relative">
                    <select
                      id="publish-locationId"
                      value={draft.locationId}
                      onChange={(e) => {
                        markTouched('locationId');
                        setDraft((prev) => ({ ...prev, locationId: e.target.value }));
                      }}
                      aria-invalid={Boolean(visibleErrors.locationId)}
                      aria-describedby={
                        visibleErrors.locationId ? 'publish-locationId-error' : undefined
                      }
                      className={`h-10 w-full appearance-none rounded-control border bg-surface-card pl-3 pr-9 text-body text-ink-primary transition-colors duration-fast ${
                        visibleErrors.locationId ? 'border-danger' : 'border-line-input'
                      }`}
                    >
                      <option value="">{EN.publish.locationPlaceholder}</option>
                      {CAMPUS_LOCATIONS.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.name} ({loc.building})
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={16}
                      strokeWidth={1.5}
                      aria-hidden="true"
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted"
                    />
                  </div>
                  {visibleErrors.locationId && (
                    <p id="publish-locationId-error" className="mt-2 text-caption text-danger">
                      {visibleErrors.locationId}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="publish-title"
                  className="mb-2 block text-caption font-medium text-ink-secondary"
                >
                  {EN.publish.titleLabel}
                </label>
                <input
                  id="publish-title"
                  type="text"
                  value={draft.title}
                  onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
                  onBlur={() => markTouched('title')}
                  placeholder={EN.publish.titlePlaceholder}
                  aria-invalid={Boolean(visibleErrors.title)}
                  aria-describedby={visibleErrors.title ? 'publish-title-error' : undefined}
                  className={inputClass('title')}
                />
                {visibleErrors.title && (
                  <p id="publish-title-error" className="mt-2 text-caption text-danger">
                    {visibleErrors.title}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="publish-description"
                  className="mb-2 block text-caption font-medium text-ink-secondary"
                >
                  {EN.publish.descriptionLabel}
                </label>
                <textarea
                  id="publish-description"
                  rows={3}
                  value={draft.description}
                  onChange={(e) => setDraft((prev) => ({ ...prev, description: e.target.value }))}
                  onBlur={() => markTouched('description')}
                  placeholder={EN.publish.descriptionPlaceholder}
                  aria-invalid={Boolean(visibleErrors.description)}
                  aria-describedby={
                    visibleErrors.description ? 'publish-description-error' : undefined
                  }
                  className={textareaClass('description')}
                />
                {visibleErrors.description && (
                  <p id="publish-description-error" className="mt-2 text-caption text-danger">
                    {visibleErrors.description}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="publish-color"
                    className="mb-2 block text-caption font-medium text-ink-secondary"
                  >
                    {EN.publish.colorLabel}
                  </label>
                  <input
                    id="publish-color"
                    type="text"
                    list="publish-color-suggestions"
                    value={draft.color}
                    onChange={(e) => setDraft((prev) => ({ ...prev, color: e.target.value }))}
                    onBlur={() => markTouched('color')}
                    placeholder={EN.publish.colorPlaceholder}
                    aria-invalid={Boolean(visibleErrors.color)}
                    aria-describedby={visibleErrors.color ? 'publish-color-error' : undefined}
                    className={inputClass('color')}
                  />
                  <datalist id="publish-color-suggestions">
                    {SUGGESTED_COLORS.map((color) => (
                      <option key={color} value={color} />
                    ))}
                  </datalist>
                  {visibleErrors.color && (
                    <p id="publish-color-error" className="mt-2 text-caption text-danger">
                      {visibleErrors.color}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="publish-brand"
                    className="mb-2 flex items-center justify-between text-caption font-medium text-ink-secondary"
                  >
                    <span>{EN.publish.brandLabel}</span>
                    <span className="font-normal text-ink-secondary">{EN.publish.optionalTag}</span>
                  </label>
                  <input
                    id="publish-brand"
                    type="text"
                    value={draft.brand}
                    onChange={(e) => setDraft((prev) => ({ ...prev, brand: e.target.value }))}
                    onBlur={() => markTouched('brand')}
                    placeholder={EN.publish.brandPlaceholder}
                    aria-invalid={Boolean(visibleErrors.brand)}
                    aria-describedby={visibleErrors.brand ? 'publish-brand-error' : undefined}
                    className={inputClass('brand')}
                  />
                  {visibleErrors.brand && (
                    <p id="publish-brand-error" className="mt-2 text-caption text-danger">
                      {visibleErrors.brand}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="publish-eventTime"
                    className="mb-2 block text-caption font-medium text-ink-secondary"
                  >
                    {draft.kind === 'lost' ? EN.publish.timeLostLabel : EN.publish.timeFoundLabel}
                  </label>
                  <input
                    id="publish-eventTime"
                    type="datetime-local"
                    value={timeInput}
                    onChange={(e) => handleTimeChange(e.target.value)}
                    onBlur={() => markTouched('eventTime')}
                    aria-invalid={Boolean(visibleErrors.eventTime)}
                    aria-describedby={
                      visibleErrors.eventTime ? 'publish-eventTime-error' : undefined
                    }
                    className={`${inputClass('eventTime')} tabular-nums`}
                  />
                  {visibleErrors.eventTime && (
                    <p id="publish-eventTime-error" className="mt-2 text-caption text-danger">
                      {visibleErrors.eventTime}
                    </p>
                  )}
                </div>
              </div>

              {/* Structured attribute tags (multi-select + custom) */}
              <div className="border-t border-line pt-5">
                <div className="flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="publish-attributes"
                    className="block text-caption font-medium text-ink-secondary"
                  >
                    {EN.publish.attributesLabel}
                  </label>
                  <span className="text-caption text-ink-secondary tabular-nums">
                    {draft.attributes.length}/{MAX_ATTRIBUTE_TAGS}
                  </span>
                </div>
                <p className="mt-1 text-caption text-ink-secondary">{EN.publish.attributesHint}</p>

                <div className="mt-3 space-y-3">
                  <div>
                    <p className="mb-2 text-caption text-ink-secondary">
                      {EN.publish.commonAttributesHeading}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {COMMON_TAG_OPTIONS.map((tag) => {
                        const selected = draft.attributes.includes(tag);
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => handleToggleTag(tag)}
                            aria-pressed={selected}
                            className={`inline-flex h-8 items-center gap-1 rounded-[6px] border px-3 text-caption font-medium transition-colors duration-fast ${
                              selected
                                ? 'border-primary bg-primary-tint text-primary-text'
                                : 'border-line bg-surface-card text-ink-secondary hover:border-line-strong hover:text-ink-primary'
                            }`}
                          >
                            {selected && <Check size={16} strokeWidth={1.5} aria-hidden="true" />}
                            <span>{tag}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-caption text-ink-secondary">
                      {EN.publish.rareMarksHeading}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {RARE_TAG_OPTIONS.map((tag) => {
                        const selected = draft.attributes.includes(tag);
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => handleToggleTag(tag)}
                            aria-pressed={selected}
                            className={`inline-flex h-8 items-center gap-1 rounded-[6px] border px-3 text-caption font-medium transition-colors duration-fast ${
                              selected
                                ? 'border-primary bg-primary-tint text-primary-text'
                                : 'border-line bg-surface-card text-ink-secondary hover:border-line-strong hover:text-ink-primary'
                            }`}
                          >
                            {selected && <Check size={16} strokeWidth={1.5} aria-hidden="true" />}
                            <span>{tag}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <input
                      id="publish-attributes"
                      type="text"
                      value={customTag}
                      onChange={(e) => setCustomTag(e.target.value)}
                      onKeyDown={handleCustomTagKeyDown}
                      placeholder={EN.publish.customTagPlaceholder}
                      aria-invalid={Boolean(visibleErrors.attributes)}
                      aria-describedby={
                        visibleErrors.attributes ? 'publish-attributes-error' : undefined
                      }
                      className={inputClass('attributes')}
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomTag}
                      className="inline-flex h-10 shrink-0 items-center gap-1 rounded-control border border-line bg-surface-card px-4 text-body font-medium text-ink-primary transition-colors duration-fast hover:border-line-strong"
                    >
                      <Plus size={16} strokeWidth={1.5} aria-hidden="true" />
                      {EN.publish.addTagButton}
                    </button>
                  </div>

                  {draft.attributes.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {draft.attributes.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 rounded-[6px] bg-surface-subtle px-2 py-1 text-caption text-ink-primary"
                        >
                          <span>{tag}</span>
                          <button
                            type="button"
                            onClick={() => handleToggleTag(tag)}
                            aria-label={`${EN.publish.removeTagPrefix} ${tag}`}
                            className="inline-flex items-center justify-center rounded-sm text-ink-secondary hover:text-ink-primary"
                          >
                            <X size={16} strokeWidth={1.5} aria-hidden="true" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  {visibleErrors.attributes && (
                    <p id="publish-attributes-error" className="text-caption text-danger">
                      {visibleErrors.attributes}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Found-only private verification & handover section */}
          {draft.kind === 'found' && (
            <section
              aria-labelledby="private-section-heading"
              className="rounded-card border border-line bg-surface-card p-6 shadow-card"
            >
              <div className="flex items-center gap-2">
                <Lock
                  size={18}
                  strokeWidth={1.5}
                  className="text-primary-text"
                  aria-hidden="true"
                />
                <h2 id="private-section-heading" className="text-section-title text-ink-primary">
                  {EN.publish.privateSectionTitle}
                </h2>
              </div>

              <div className="mt-4 flex items-start gap-3 rounded-control border border-line bg-primary-tint p-4">
                <ShieldCheck
                  size={18}
                  strokeWidth={1.5}
                  className="mt-1 shrink-0 text-primary-text"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-body font-medium text-ink-primary">
                    {EN.publish.privateBannerTitle}
                  </p>
                  <p className="mt-1 text-caption text-ink-secondary">
                    {EN.publish.privateBannerBody}
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-5">
                <div>
                  <label
                    htmlFor="publish-hiddenDetail"
                    className="mb-2 block text-caption font-medium text-ink-secondary"
                  >
                    {EN.publish.hiddenDetailLabel}
                  </label>
                  <input
                    id="publish-hiddenDetail"
                    type="text"
                    value={draft.hiddenDetail}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, hiddenDetail: e.target.value }))
                    }
                    onBlur={() => markTouched('hiddenDetail')}
                    placeholder={EN.publish.hiddenDetailPlaceholder}
                    aria-invalid={Boolean(visibleErrors.hiddenDetail)}
                    aria-describedby={
                      visibleErrors.hiddenDetail ? 'publish-hiddenDetail-error' : undefined
                    }
                    className={inputClass('hiddenDetail')}
                  />
                  <p className="mt-1 text-caption text-ink-secondary">
                    {EN.publish.hiddenDetailHint}
                  </p>
                  {visibleErrors.hiddenDetail && (
                    <p id="publish-hiddenDetail-error" className="mt-1 text-caption text-danger">
                      {visibleErrors.hiddenDetail}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="publish-question"
                    className="mb-2 block text-caption font-medium text-ink-secondary"
                  >
                    {EN.publish.questionLabel}
                  </label>
                  <input
                    id="publish-question"
                    type="text"
                    value={draft.question}
                    onChange={(e) => setDraft((prev) => ({ ...prev, question: e.target.value }))}
                    onBlur={() => markTouched('question')}
                    placeholder={EN.publish.questionPlaceholder}
                    aria-invalid={Boolean(visibleErrors.question)}
                    aria-describedby={visibleErrors.question ? 'publish-question-error' : undefined}
                    className={inputClass('question')}
                  />
                  <p className="mt-1 text-caption text-ink-secondary">{EN.publish.questionHint}</p>
                  {visibleErrors.question && (
                    <p id="publish-question-error" className="mt-1 text-caption text-danger">
                      {visibleErrors.question}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="publish-acceptedAnswersInput"
                    className="mb-2 block text-caption font-medium text-ink-secondary"
                  >
                    {EN.publish.acceptedAnswersLabel}
                  </label>
                  <input
                    id="publish-acceptedAnswersInput"
                    type="text"
                    value={draft.acceptedAnswersInput}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, acceptedAnswersInput: e.target.value }))
                    }
                    onBlur={() => markTouched('acceptedAnswersInput')}
                    placeholder={EN.publish.acceptedAnswersPlaceholder}
                    aria-invalid={Boolean(visibleErrors.acceptedAnswersInput)}
                    aria-describedby={
                      visibleErrors.acceptedAnswersInput
                        ? 'publish-acceptedAnswersInput-error'
                        : undefined
                    }
                    className={inputClass('acceptedAnswersInput')}
                  />
                  <p className="mt-1 text-caption text-ink-secondary">
                    {EN.publish.acceptedAnswersHint}
                  </p>
                  {parsedAnswers.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="text-caption text-ink-secondary">
                        {EN.publish.parsedAnswersPrefix}:
                      </span>
                      {parsedAnswers.map((ans) => (
                        <span
                          key={ans}
                          className="rounded-[6px] bg-surface-subtle px-2 py-1 text-caption text-ink-primary"
                        >
                          {ans}
                        </span>
                      ))}
                    </div>
                  )}
                  {visibleErrors.acceptedAnswersInput && (
                    <p
                      id="publish-acceptedAnswersInput-error"
                      className="mt-1 text-caption text-danger"
                    >
                      {visibleErrors.acceptedAnswersInput}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="publish-handoverInfo"
                    className="mb-2 block text-caption font-medium text-ink-secondary"
                  >
                    {EN.publish.handoverInfoLabel}
                  </label>
                  <textarea
                    id="publish-handoverInfo"
                    rows={2}
                    value={draft.handoverInfo}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, handoverInfo: e.target.value }))
                    }
                    onBlur={() => markTouched('handoverInfo')}
                    placeholder={EN.publish.handoverInfoPlaceholder}
                    aria-invalid={Boolean(visibleErrors.handoverInfo)}
                    aria-describedby={
                      visibleErrors.handoverInfo ? 'publish-handoverInfo-error' : undefined
                    }
                    className={textareaClass('handoverInfo')}
                  />
                  <p className="mt-1 text-caption text-ink-secondary">
                    {EN.publish.handoverInfoHint}
                  </p>
                  {visibleErrors.handoverInfo && (
                    <p id="publish-handoverInfo-error" className="mt-1 text-caption text-danger">
                      {visibleErrors.handoverInfo}
                    </p>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Form actions */}
          <div className="flex flex-wrap items-center justify-end gap-3">
            <Link
              to="/"
              className="inline-flex h-10 items-center justify-center rounded-control border border-line bg-surface-card px-4 text-body font-medium text-ink-secondary transition-colors duration-fast hover:border-line-strong hover:text-ink-primary"
            >
              {EN.publish.cancel}
            </Link>
            <button
              type="submit"
              className="inline-flex h-10 items-center justify-center rounded-control bg-primary px-5 text-body font-medium text-white transition-colors duration-fast hover:bg-primary-hover"
            >
              {draft.kind === 'lost' ? EN.publish.submitLost : EN.publish.submitFound}
            </button>
          </div>
        </form>

        {/* Live public preview pane (strictly isolated PublicPost rendering) */}
        <aside
          id="live-preview-panel"
          aria-label={EN.publish.previewHeading}
          className="space-y-4 lg:sticky lg:top-20"
        >
          <div>
            <h2 className="text-section-title text-ink-primary">{EN.publish.previewHeading}</h2>
            <p className="mt-1 text-caption text-ink-secondary">{EN.publish.previewSubheading}</p>
          </div>

          <PostCard
            post={previewPost}
            locationName={locationName}
            bestMatch={null}
            now={initialNow}
            index={0}
            interactive={false}
          />

          {draft.kind === 'found' && (
            <div className="rounded-card border border-line bg-surface-card p-5 shadow-card">
              <div className="flex items-center gap-2 text-body font-medium text-ink-primary">
                <Lock
                  size={16}
                  strokeWidth={1.5}
                  className="text-primary-text"
                  aria-hidden="true"
                />
                <span>{EN.publish.privacyGuaranteeHeading}</span>
              </div>
              <ul className="mt-3 space-y-2 text-caption text-ink-secondary">
                {EN.publish.privacyGuaranteeItems.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check
                      size={16}
                      strokeWidth={1.5}
                      className="mt-1 shrink-0 text-primary-text"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
