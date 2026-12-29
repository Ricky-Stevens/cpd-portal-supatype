import type {
  All,
  Any,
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
  Role,
  Rows,
  Unique,
  UUID,
  WithTimestamps,
} from "@supatype/types";

type IsOwner = Role<"owner">;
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
    access: {
      read: Any<[Visible, IsOwner]>;
      create: IsOwner;
      update: IsOwner;
      delete: Private;
    };
    mcp: {
      description: "A CPD goal of the site owner. It is one card on the home page and it has its own page";
      expose: ["read", "create", "update"];
      toolPrefix: "goal";
      fields: {
        describe: {
          slug: "Page address, such as learn-rust: lowercase words with hyphens. It cannot change later";
          description: "State the result that the owner wants";
          status: "open is in progress, upcoming is planned, completed is done";
          tags: "Lowercase. An update replaces the full list";
          hidden: "true removes the goal and its activities from the public site. Use it in place of a delete";
        };
      };
    };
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
    mcp: {
      description: "A type of activity, such as Book, Webinar or Conference";
      expose: ["read"];
      toolPrefix: "format";
    };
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
      read: Any<[All<[Visible, InVisibleGoal]>, IsOwner]>;
      create: IsOwner;
      update: IsOwner;
      delete: Private;
    };
    mcp: {
      description: "Something that the site owner did or plans to do for a goal, such as a book, a course or a talk";
      expose: ["read", "create", "update"];
      toolPrefix: "activity";
      fields: {
        describe: {
          full_date: "YYYY-MM-DD: the day of the work, or the planned day. Ask when it is not clear";
          status: "upcoming shows as Planned. completed needs the day of the work in full_date";
          notes: "Markdown bullets of what the owner learned. The first bold sentence shows as the finding";
          references: "Plain text with one public link on each line";
          tags: "Lowercase. An update replaces the full list";
          hidden: "true removes the activity from the public site. Use it in place of a delete";
          goal: "The id of the goal, from goal_list";
          format: "The id of the type, from format_list";
        };
      };
    };
    indexes: [{ fields: ["goal_id"] }, { fields: ["format_id"] }, { fields: ["full_date"] }];
    versions: { drafts: false; keep: 100 };
  }
>;
