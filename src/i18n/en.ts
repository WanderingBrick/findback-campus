/**
 * Centralized English copy for FindBack Campus.
 * Style: Short, verb-first, factual copy for overseas judges and campus users.
 * Never scatter hardcoded user-facing strings inside components.
 */

export const EN = {
  brand: {
    name: 'FindBack Campus',
    shortName: 'FindBack',
    tagline: 'Lost something? Post it. We match it against found items automatically.',
    footerNotice:
      'Client-side only. Posts stay in your browser storage. Sample entries are labeled DEMO.',
  },
  nav: {
    skipToContent: 'Skip to main content',
    feed: 'Feed',
    about: 'How it works',
    postItem: 'Post Item',
    postItemShort: 'Post',
    toggleDarkMode: 'Switch to dark theme',
    toggleLightMode: 'Switch to light theme',
    primaryNavLabel: 'Primary navigation',
  },
  home: {
    pageTitle: 'Campus Lost & Found',
    subtitle: 'Lost something? Post it. We match it against found items automatically.',
    metrics: {
      openPosts: 'Open posts',
      highMatches: 'High matches',
      returned: 'Returned',
    },
    tabs: {
      lost: 'Lost',
      found: 'Found',
      listLabel: 'Item feed type',
    },
    filters: {
      heading: 'Filter items',
      searchLabel: 'Search keywords',
      searchPlaceholder: 'Color, brand, or location...',
      clearSearchLabel: 'Clear search query',
      categoryLabel: 'Category',
      allCategories: 'All categories',
      locationLabel: 'Campus location',
      allLocations: 'All locations',
      timeRangeLabel: 'Time range',
      timeAny: 'Any time',
      time24h: 'Past 24 hours',
      time7d: 'Past 7 days',
      time30d: 'Past 30 days',
      clearAll: 'Reset filters',
      mobileToggle: 'Filters',
      rankedBySimilarity: 'Ranked by text similarity',
    },
    feed: {
      showingLabel: 'Showing',
      itemSingular: 'item',
      itemPlural: 'items',
      viewDetails: 'View matches',
      privacyProtected: 'Hidden detail protected',
      highMatchPrefix: 'High match',
      demoBadge: 'DEMO',
      demoTooltip: 'Sample demonstration record',
      unknownLocation: 'Campus location',
    },
    empty: {
      filteredMessage: 'No items match these filters. Broaden your search or post a new report.',
      emptyFeedMessage: 'No reports in this feed yet. Post an item to start automatic matching.',
      resetAction: 'Reset filters',
      postAction: 'Post Item',
    },
  },
  categories: {
    umbrella: 'Umbrella',
    electronics: 'Electronics',
    documents: 'Documents',
    keys: 'Keys',
    clothing: 'Clothing',
    bottle: 'Bottle',
    bag: 'Bag',
    other: 'Other',
  },
  statuses: {
    open: 'Open',
    matched: 'Matched',
    claimed: 'Claimed',
    returned: 'Returned',
    closed: 'Closed',
  },
  shells: {
    backToFeed: 'Back to feed',
    stageBadge: 'Route shell',
    postDetail: {
      title: 'Item Detail & Matches',
      description:
        'Displays full public item metadata alongside ranked candidate matches and five-factor score bars.',
      nextStage: 'Scheduled for Stage 5.',
      postIdLabel: 'Selected item ID',
    },
    publish: {
      title: 'Post a Lost or Found Item',
      description:
        'Structured form for public attributes plus private verification questions on found-item reports.',
      nextStage: 'Scheduled for Stage 4.',
    },
    claim: {
      title: 'Verify Ownership to Claim',
      description:
        'Answer the finder verification prompt without exposing hidden details. Three consecutive misses lock attempts for 10 minutes.',
      nextStage: 'Scheduled for Stage 6.',
      postIdLabel: 'Claim target ID',
    },
    about: {
      title: 'How FindBack Campus Works',
      description:
        'Explains the five-factor rule-based matching score, data-isolation privacy model, demo dataset notice, and AI tool disclosure.',
      nextStage: 'Scheduled for Stage 7.',
    },
  },
} as const;
