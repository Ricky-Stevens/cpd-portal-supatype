import type {
  All,
  DateOnly,
  Default,
  Eq,
  HasMany,
  Immutable,
  In,
  Int,
  Literal,
  Markdown,
  Matches,
  MaxItems,
  MaxLength,
  MinLength,
  Model,
  Optional,
  Private,
  Public,
  RelatedTo,
  Rows,
  Unique,
  UUID,
  WithTimestamps,
} from "@supatype/types";

type Visible = Eq<"hidden", Literal<false>>;
type InVisibleGoal = In<"goal_id", Rows<"goal", "id", Visible>>;

export type Goal = Model<
  WithTimestamps<{
    id: UUID;
    slug: Immutable<Unique<MaxLength<string, 200>>>;
    title: MinLength<MaxLength<string, 500>, 3>;
    description: MinLength<MaxLength<string, 5000>, 10>;
    status: Default<"open" | "upcoming" | "completed", "open">;
    tags: Optional<MaxItems<string[], 20>>;
    hidden: Default<boolean, false>;
    activities: HasMany<Activity>;
  }>,
  {
    access: { read: Visible; create: Private; update: Private; delete: Private };
    constraints: [Matches<"slug", "^[a-z0-9]+(-[a-z0-9]+)*$">];
    versions: { drafts: false; keep: 100 };
  }
>;

export type ActivityFormat = Model<
  WithTimestamps<{
    id: UUID;
    name: Unique<MinLength<MaxLength<string, 100>, 2>>;
    color: string;
    sort_order: Default<Int, 0>;
  }>,
  {
    access: { read: Public; create: Private; update: Private; delete: Private };
    versions: { drafts: false; keep: 100 };
  }
>;

export type Activity = Model<
  WithTimestamps<{
    id: UUID;
    title: MinLength<MaxLength<string, 500>, 3>;
    full_date: DateOnly;
    status: Default<"upcoming" | "in_progress" | "completed", "upcoming">;
    notes: Optional<MaxLength<Markdown, 10000>>;
    references: Optional<MaxLength<string, 5000>>;
    tags: Optional<MaxItems<string[], 20>>;
    hidden: Default<boolean, false>;
    goal: RelatedTo<Goal, { required: true; onDelete: "restrict" }>;
    format: RelatedTo<ActivityFormat, { required: true; onDelete: "restrict" }>;
  }>,
  {
    access: {
      read: All<[Visible, InVisibleGoal]>;
      create: Private;
      update: Private;
      delete: Private;
    };
    indexes: [{ fields: ["goal_id"] }, { fields: ["format_id"] }, { fields: ["full_date"] }];
    versions: { drafts: false; keep: 100 };
  }
>;
