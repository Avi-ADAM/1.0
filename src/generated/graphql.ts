export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
export type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]?: Maybe<T[SubKey]> };
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]: Maybe<T[SubKey]> };
export type MakeEmpty<T extends { [key: string]: unknown }, K extends keyof T> = { [_ in K]?: never };
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
  Date: { input: any; output: any; }
  DateTime: { input: any; output: any; }
  I18NLocaleCode: { input: any; output: any; }
  JSON: { input: any; output: any; }
  Long: { input: any; output: any; }
  Upload: { input: any; output: any; }
};

export type Act = {
  __typename?: 'Act';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  dateF?: Maybe<Scalars['DateTime']['output']>;
  dateS?: Maybe<Scalars['DateTime']['output']>;
  des?: Maybe<Scalars['String']['output']>;
  externalId?: Maybe<Scalars['String']['output']>;
  forums?: Maybe<ForumRelationResponseCollection>;
  fulfillment_step?: Maybe<FulfillmentStepEntityResponse>;
  handoffs?: Maybe<Array<Maybe<ComponentProjectsHandoff>>>;
  hashivut?: Maybe<Enum_Act_Hashivut>;
  isAssigned?: Maybe<Scalars['Boolean']['output']>;
  link?: Maybe<Scalars['String']['output']>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<ActRelationResponseCollection>;
  mesimabetahaliches?: Maybe<MesimabetahalichRelationResponseCollection>;
  my?: Maybe<UsersPermissionsUserRelationResponseCollection>;
  myIshur?: Maybe<Scalars['Boolean']['output']>;
  naasa?: Maybe<Scalars['Boolean']['output']>;
  negopendmissions?: Maybe<NegopendmissionRelationResponseCollection>;
  open_mission?: Maybe<OpenMissionEntityResponse>;
  order?: Maybe<OrderEntityResponse>;
  order_line?: Maybe<OrderLineEntityResponse>;
  partofs?: Maybe<PartofRelationResponseCollection>;
  pendm?: Maybe<PendmEntityResponse>;
  project?: Maybe<ProjectEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  shem?: Maybe<Scalars['String']['output']>;
  source?: Maybe<Enum_Act_Source>;
  status?: Maybe<Scalars['Int']['output']>;
  tafkidims?: Maybe<TafkidimRelationResponseCollection>;
  taskdis?: Maybe<Array<Maybe<ComponentProjectsTaskdis>>>;
  timegrama?: Maybe<TimegramaEntityResponse>;
  timers?: Maybe<TimerRelationResponseCollection>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  userAndIshur?: Maybe<Array<Maybe<ComponentNewUserAndIshur>>>;
  vali?: Maybe<UsersPermissionsUserEntityResponse>;
  valiIshur?: Maybe<Scalars['Boolean']['output']>;
};


export type ActForumsArgs = {
  filters?: InputMaybe<ForumFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ActHandoffsArgs = {
  filters?: InputMaybe<ComponentProjectsHandoffFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ActLocalizationsArgs = {
  filters?: InputMaybe<ActFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ActMesimabetahalichesArgs = {
  filters?: InputMaybe<MesimabetahalichFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ActMyArgs = {
  filters?: InputMaybe<UsersPermissionsUserFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ActNegopendmissionsArgs = {
  filters?: InputMaybe<NegopendmissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ActPartofsArgs = {
  filters?: InputMaybe<PartofFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ActTafkidimsArgs = {
  filters?: InputMaybe<TafkidimFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ActTaskdisArgs = {
  filters?: InputMaybe<ComponentProjectsTaskdisFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ActTimersArgs = {
  filters?: InputMaybe<TimerFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ActUserAndIshurArgs = {
  filters?: InputMaybe<ComponentNewUserAndIshurFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type ActEntity = {
  __typename?: 'ActEntity';
  attributes?: Maybe<Act>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type ActEntityResponse = {
  __typename?: 'ActEntityResponse';
  data?: Maybe<ActEntity>;
};

export type ActEntityResponseCollection = {
  __typename?: 'ActEntityResponseCollection';
  data: Array<ActEntity>;
  meta: ResponseCollectionMeta;
};

export type ActFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ActFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  dateF?: InputMaybe<DateTimeFilterInput>;
  dateS?: InputMaybe<DateTimeFilterInput>;
  des?: InputMaybe<StringFilterInput>;
  externalId?: InputMaybe<StringFilterInput>;
  forums?: InputMaybe<ForumFiltersInput>;
  fulfillment_step?: InputMaybe<FulfillmentStepFiltersInput>;
  handoffs?: InputMaybe<ComponentProjectsHandoffFiltersInput>;
  hashivut?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  isAssigned?: InputMaybe<BooleanFilterInput>;
  link?: InputMaybe<StringFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<ActFiltersInput>;
  mesimabetahaliches?: InputMaybe<MesimabetahalichFiltersInput>;
  my?: InputMaybe<UsersPermissionsUserFiltersInput>;
  myIshur?: InputMaybe<BooleanFilterInput>;
  naasa?: InputMaybe<BooleanFilterInput>;
  negopendmissions?: InputMaybe<NegopendmissionFiltersInput>;
  not?: InputMaybe<ActFiltersInput>;
  open_mission?: InputMaybe<OpenMissionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ActFiltersInput>>>;
  order?: InputMaybe<OrderFiltersInput>;
  order_line?: InputMaybe<OrderLineFiltersInput>;
  partofs?: InputMaybe<PartofFiltersInput>;
  pendm?: InputMaybe<PendmFiltersInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  shem?: InputMaybe<StringFilterInput>;
  source?: InputMaybe<StringFilterInput>;
  status?: InputMaybe<IntFilterInput>;
  tafkidims?: InputMaybe<TafkidimFiltersInput>;
  taskdis?: InputMaybe<ComponentProjectsTaskdisFiltersInput>;
  timegrama?: InputMaybe<TimegramaFiltersInput>;
  timers?: InputMaybe<TimerFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  userAndIshur?: InputMaybe<ComponentNewUserAndIshurFiltersInput>;
  vali?: InputMaybe<UsersPermissionsUserFiltersInput>;
  valiIshur?: InputMaybe<BooleanFilterInput>;
};

export type ActInput = {
  dateF?: InputMaybe<Scalars['DateTime']['input']>;
  dateS?: InputMaybe<Scalars['DateTime']['input']>;
  des?: InputMaybe<Scalars['String']['input']>;
  externalId?: InputMaybe<Scalars['String']['input']>;
  forums?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  fulfillment_step?: InputMaybe<Scalars['ID']['input']>;
  handoffs?: InputMaybe<Array<InputMaybe<ComponentProjectsHandoffInput>>>;
  hashivut?: InputMaybe<Enum_Act_Hashivut>;
  isAssigned?: InputMaybe<Scalars['Boolean']['input']>;
  link?: InputMaybe<Scalars['String']['input']>;
  mesimabetahaliches?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  my?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  myIshur?: InputMaybe<Scalars['Boolean']['input']>;
  naasa?: InputMaybe<Scalars['Boolean']['input']>;
  negopendmissions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  open_mission?: InputMaybe<Scalars['ID']['input']>;
  order?: InputMaybe<Scalars['ID']['input']>;
  order_line?: InputMaybe<Scalars['ID']['input']>;
  partofs?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pendm?: InputMaybe<Scalars['ID']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  shem?: InputMaybe<Scalars['String']['input']>;
  source?: InputMaybe<Enum_Act_Source>;
  status?: InputMaybe<Scalars['Int']['input']>;
  tafkidims?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  taskdis?: InputMaybe<Array<InputMaybe<ComponentProjectsTaskdisInput>>>;
  timegrama?: InputMaybe<Scalars['ID']['input']>;
  timers?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  userAndIshur?: InputMaybe<Array<InputMaybe<ComponentNewUserAndIshurInput>>>;
  vali?: InputMaybe<Scalars['ID']['input']>;
  valiIshur?: InputMaybe<Scalars['Boolean']['input']>;
};

export type ActRelationResponseCollection = {
  __typename?: 'ActRelationResponseCollection';
  data: Array<ActEntity>;
};

export type Actt = {
  __typename?: 'Actt';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  link?: Maybe<Scalars['String']['output']>;
  name?: Maybe<Scalars['String']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  timegrama?: Maybe<TimegramaEntityResponse>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type ActtEntity = {
  __typename?: 'ActtEntity';
  attributes?: Maybe<Actt>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type ActtEntityResponse = {
  __typename?: 'ActtEntityResponse';
  data?: Maybe<ActtEntity>;
};

export type ActtEntityResponseCollection = {
  __typename?: 'ActtEntityResponseCollection';
  data: Array<ActtEntity>;
  meta: ResponseCollectionMeta;
};

export type ActtFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ActtFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  link?: InputMaybe<StringFilterInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<ActtFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ActtFiltersInput>>>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  timegrama?: InputMaybe<TimegramaFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type ActtInput = {
  link?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  timegrama?: InputMaybe<Scalars['ID']['input']>;
};

export type AiKey = {
  __typename?: 'AiKey';
  cipher: Scalars['String']['output'];
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  last4?: Maybe<Scalars['String']['output']>;
  provider: Scalars['String']['output'];
  testedAt?: Maybe<Scalars['DateTime']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  userId: Scalars['String']['output'];
};

export type AiKeyEntity = {
  __typename?: 'AiKeyEntity';
  attributes?: Maybe<AiKey>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type AiKeyEntityResponse = {
  __typename?: 'AiKeyEntityResponse';
  data?: Maybe<AiKeyEntity>;
};

export type AiKeyEntityResponseCollection = {
  __typename?: 'AiKeyEntityResponseCollection';
  data: Array<AiKeyEntity>;
  meta: ResponseCollectionMeta;
};

export type AiKeyFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<AiKeyFiltersInput>>>;
  cipher?: InputMaybe<StringFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  last4?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<AiKeyFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<AiKeyFiltersInput>>>;
  provider?: InputMaybe<StringFilterInput>;
  testedAt?: InputMaybe<DateTimeFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  userId?: InputMaybe<StringFilterInput>;
};

export type AiKeyInput = {
  cipher?: InputMaybe<Scalars['String']['input']>;
  last4?: InputMaybe<Scalars['String']['input']>;
  provider?: InputMaybe<Scalars['String']['input']>;
  testedAt?: InputMaybe<Scalars['DateTime']['input']>;
  userId?: InputMaybe<Scalars['String']['input']>;
};

export type AmanaAnswer = {
  __typename?: 'AmanaAnswer';
  because?: Maybe<Enum_Amanaanswer_Because>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  hear?: Maybe<Scalars['Boolean']['output']>;
  intention?: Maybe<AmanaIntentionEntityResponse>;
  key: Scalars['String']['output'];
  lang?: Maybe<Scalars['String']['output']>;
  place?: Maybe<CuntryEntityResponse>;
  proposal?: Maybe<AmanaProposalEntityResponse>;
  say?: Maybe<Scalars['Boolean']['output']>;
  saying?: Maybe<AmanaSayingEntityResponse>;
  stop?: Maybe<Scalars['String']['output']>;
  text?: Maybe<AmanaTextEntityResponse>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  voter: Scalars['String']['output'];
};

export type AmanaAnswerEntity = {
  __typename?: 'AmanaAnswerEntity';
  attributes?: Maybe<AmanaAnswer>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type AmanaAnswerEntityResponse = {
  __typename?: 'AmanaAnswerEntityResponse';
  data?: Maybe<AmanaAnswerEntity>;
};

export type AmanaAnswerEntityResponseCollection = {
  __typename?: 'AmanaAnswerEntityResponseCollection';
  data: Array<AmanaAnswerEntity>;
  meta: ResponseCollectionMeta;
};

export type AmanaAnswerFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<AmanaAnswerFiltersInput>>>;
  because?: InputMaybe<StringFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  hear?: InputMaybe<BooleanFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  intention?: InputMaybe<AmanaIntentionFiltersInput>;
  key?: InputMaybe<StringFilterInput>;
  lang?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<AmanaAnswerFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<AmanaAnswerFiltersInput>>>;
  place?: InputMaybe<CuntryFiltersInput>;
  proposal?: InputMaybe<AmanaProposalFiltersInput>;
  say?: InputMaybe<BooleanFilterInput>;
  saying?: InputMaybe<AmanaSayingFiltersInput>;
  stop?: InputMaybe<StringFilterInput>;
  text?: InputMaybe<AmanaTextFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  voter?: InputMaybe<StringFilterInput>;
};

export type AmanaAnswerInput = {
  because?: InputMaybe<Enum_Amanaanswer_Because>;
  hear?: InputMaybe<Scalars['Boolean']['input']>;
  intention?: InputMaybe<Scalars['ID']['input']>;
  key?: InputMaybe<Scalars['String']['input']>;
  lang?: InputMaybe<Scalars['String']['input']>;
  place?: InputMaybe<Scalars['ID']['input']>;
  proposal?: InputMaybe<Scalars['ID']['input']>;
  say?: InputMaybe<Scalars['Boolean']['input']>;
  saying?: InputMaybe<Scalars['ID']['input']>;
  stop?: InputMaybe<Scalars['String']['input']>;
  text?: InputMaybe<Scalars['ID']['input']>;
  voter?: InputMaybe<Scalars['String']['input']>;
};

export type AmanaIntention = {
  __typename?: 'AmanaIntention';
  clause?: Maybe<Scalars['Int']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  key: Scalars['String']['output'];
  note?: Maybe<Scalars['String']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type AmanaIntentionEntity = {
  __typename?: 'AmanaIntentionEntity';
  attributes?: Maybe<AmanaIntention>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type AmanaIntentionEntityResponse = {
  __typename?: 'AmanaIntentionEntityResponse';
  data?: Maybe<AmanaIntentionEntity>;
};

export type AmanaIntentionEntityResponseCollection = {
  __typename?: 'AmanaIntentionEntityResponseCollection';
  data: Array<AmanaIntentionEntity>;
  meta: ResponseCollectionMeta;
};

export type AmanaIntentionFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<AmanaIntentionFiltersInput>>>;
  clause?: InputMaybe<IntFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  key?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<AmanaIntentionFiltersInput>;
  note?: InputMaybe<StringFilterInput>;
  or?: InputMaybe<Array<InputMaybe<AmanaIntentionFiltersInput>>>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type AmanaIntentionInput = {
  clause?: InputMaybe<Scalars['Int']['input']>;
  key?: InputMaybe<Scalars['String']['input']>;
  note?: InputMaybe<Scalars['String']['input']>;
};

export type AmanaIntentionRelationResponseCollection = {
  __typename?: 'AmanaIntentionRelationResponseCollection';
  data: Array<AmanaIntentionEntity>;
};

export type AmanaProposal = {
  __typename?: 'AmanaProposal';
  author?: Maybe<Scalars['String']['output']>;
  base?: Maybe<AmanaVersionEntityResponse>;
  candidateText?: Maybe<AmanaTextEntityResponse>;
  candidateVersion?: Maybe<AmanaVersionEntityResponse>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  decidedAt?: Maybe<Scalars['DateTime']['output']>;
  intention?: Maybe<AmanaIntentionEntityResponse>;
  key?: Maybe<Scalars['String']['output']>;
  kind: Enum_Amanaproposal_Kind;
  lang: Scalars['String']['output'];
  origin?: Maybe<Enum_Amanaproposal_Origin>;
  part?: Maybe<Scalars['String']['output']>;
  sameMeaning: Scalars['Boolean']['output'];
  source?: Maybe<Scalars['String']['output']>;
  state: Enum_Amanaproposal_State;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  words?: Maybe<Scalars['String']['output']>;
};

export type AmanaProposalEntity = {
  __typename?: 'AmanaProposalEntity';
  attributes?: Maybe<AmanaProposal>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type AmanaProposalEntityResponse = {
  __typename?: 'AmanaProposalEntityResponse';
  data?: Maybe<AmanaProposalEntity>;
};

export type AmanaProposalEntityResponseCollection = {
  __typename?: 'AmanaProposalEntityResponseCollection';
  data: Array<AmanaProposalEntity>;
  meta: ResponseCollectionMeta;
};

export type AmanaProposalFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<AmanaProposalFiltersInput>>>;
  author?: InputMaybe<StringFilterInput>;
  base?: InputMaybe<AmanaVersionFiltersInput>;
  candidateText?: InputMaybe<AmanaTextFiltersInput>;
  candidateVersion?: InputMaybe<AmanaVersionFiltersInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  decidedAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  intention?: InputMaybe<AmanaIntentionFiltersInput>;
  key?: InputMaybe<StringFilterInput>;
  kind?: InputMaybe<StringFilterInput>;
  lang?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<AmanaProposalFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<AmanaProposalFiltersInput>>>;
  origin?: InputMaybe<StringFilterInput>;
  part?: InputMaybe<StringFilterInput>;
  sameMeaning?: InputMaybe<BooleanFilterInput>;
  source?: InputMaybe<StringFilterInput>;
  state?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  words?: InputMaybe<StringFilterInput>;
};

export type AmanaProposalInput = {
  author?: InputMaybe<Scalars['String']['input']>;
  base?: InputMaybe<Scalars['ID']['input']>;
  candidateText?: InputMaybe<Scalars['ID']['input']>;
  candidateVersion?: InputMaybe<Scalars['ID']['input']>;
  decidedAt?: InputMaybe<Scalars['DateTime']['input']>;
  intention?: InputMaybe<Scalars['ID']['input']>;
  key?: InputMaybe<Scalars['String']['input']>;
  kind?: InputMaybe<Enum_Amanaproposal_Kind>;
  lang?: InputMaybe<Scalars['String']['input']>;
  origin?: InputMaybe<Enum_Amanaproposal_Origin>;
  part?: InputMaybe<Scalars['String']['input']>;
  sameMeaning?: InputMaybe<Scalars['Boolean']['input']>;
  source?: InputMaybe<Scalars['String']['input']>;
  state?: InputMaybe<Enum_Amanaproposal_State>;
  words?: InputMaybe<Scalars['String']['input']>;
};

export type AmanaSaying = {
  __typename?: 'AmanaSaying';
  about?: Maybe<AmanaIntentionRelationResponseCollection>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  disagrees?: Maybe<AmanaIntentionRelationResponseCollection>;
  key: Scalars['String']['output'];
  kind: Enum_Amanasaying_Kind;
  lang: Scalars['String']['output'];
  original?: Maybe<AmanaSayingEntityResponse>;
  source?: Maybe<Scalars['String']['output']>;
  sourceCheckedAt?: Maybe<Scalars['DateTime']['output']>;
  sourceUrl?: Maybe<Scalars['String']['output']>;
  state: Enum_Amanasaying_State;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  words: Scalars['String']['output'];
};


export type AmanaSayingAboutArgs = {
  filters?: InputMaybe<AmanaIntentionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type AmanaSayingDisagreesArgs = {
  filters?: InputMaybe<AmanaIntentionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type AmanaSayingEntity = {
  __typename?: 'AmanaSayingEntity';
  attributes?: Maybe<AmanaSaying>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type AmanaSayingEntityResponse = {
  __typename?: 'AmanaSayingEntityResponse';
  data?: Maybe<AmanaSayingEntity>;
};

export type AmanaSayingEntityResponseCollection = {
  __typename?: 'AmanaSayingEntityResponseCollection';
  data: Array<AmanaSayingEntity>;
  meta: ResponseCollectionMeta;
};

export type AmanaSayingFiltersInput = {
  about?: InputMaybe<AmanaIntentionFiltersInput>;
  and?: InputMaybe<Array<InputMaybe<AmanaSayingFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  disagrees?: InputMaybe<AmanaIntentionFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  key?: InputMaybe<StringFilterInput>;
  kind?: InputMaybe<StringFilterInput>;
  lang?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<AmanaSayingFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<AmanaSayingFiltersInput>>>;
  original?: InputMaybe<AmanaSayingFiltersInput>;
  source?: InputMaybe<StringFilterInput>;
  sourceCheckedAt?: InputMaybe<DateTimeFilterInput>;
  sourceUrl?: InputMaybe<StringFilterInput>;
  state?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  words?: InputMaybe<StringFilterInput>;
};

export type AmanaSayingInput = {
  about?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  disagrees?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  key?: InputMaybe<Scalars['String']['input']>;
  kind?: InputMaybe<Enum_Amanasaying_Kind>;
  lang?: InputMaybe<Scalars['String']['input']>;
  original?: InputMaybe<Scalars['ID']['input']>;
  source?: InputMaybe<Scalars['String']['input']>;
  sourceCheckedAt?: InputMaybe<Scalars['DateTime']['input']>;
  sourceUrl?: InputMaybe<Scalars['String']['input']>;
  state?: InputMaybe<Enum_Amanasaying_State>;
  words?: InputMaybe<Scalars['String']['input']>;
};

export type AmanaSignature = {
  __typename?: 'AmanaSignature';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  endedAt?: Maybe<Scalars['DateTime']['output']>;
  endedBy?: Maybe<Enum_Amanasignature_Endedby>;
  key: Scalars['String']['output'];
  name: Scalars['String']['output'];
  saying?: Maybe<AmanaSayingEntityResponse>;
  signedAt: Scalars['DateTime']['output'];
  signedBy?: Maybe<Scalars['String']['output']>;
  signer?: Maybe<ChezinEntityResponse>;
  text?: Maybe<AmanaTextEntityResponse>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type AmanaSignatureEntity = {
  __typename?: 'AmanaSignatureEntity';
  attributes?: Maybe<AmanaSignature>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type AmanaSignatureEntityResponse = {
  __typename?: 'AmanaSignatureEntityResponse';
  data?: Maybe<AmanaSignatureEntity>;
};

export type AmanaSignatureEntityResponseCollection = {
  __typename?: 'AmanaSignatureEntityResponseCollection';
  data: Array<AmanaSignatureEntity>;
  meta: ResponseCollectionMeta;
};

export type AmanaSignatureFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<AmanaSignatureFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  endedAt?: InputMaybe<DateTimeFilterInput>;
  endedBy?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  key?: InputMaybe<StringFilterInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<AmanaSignatureFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<AmanaSignatureFiltersInput>>>;
  saying?: InputMaybe<AmanaSayingFiltersInput>;
  signedAt?: InputMaybe<DateTimeFilterInput>;
  signedBy?: InputMaybe<StringFilterInput>;
  signer?: InputMaybe<ChezinFiltersInput>;
  text?: InputMaybe<AmanaTextFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type AmanaSignatureInput = {
  endedAt?: InputMaybe<Scalars['DateTime']['input']>;
  endedBy?: InputMaybe<Enum_Amanasignature_Endedby>;
  key?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  saying?: InputMaybe<Scalars['ID']['input']>;
  signedAt?: InputMaybe<Scalars['DateTime']['input']>;
  signedBy?: InputMaybe<Scalars['String']['input']>;
  signer?: InputMaybe<Scalars['ID']['input']>;
  text?: InputMaybe<Scalars['ID']['input']>;
};

export type AmanaText = {
  __typename?: 'AmanaText';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  key: Scalars['String']['output'];
  lang: Scalars['String']['output'];
  lockedAt?: Maybe<Scalars['DateTime']['output']>;
  parts: Scalars['JSON']['output'];
  source: Enum_Amanatext_Source;
  state: Enum_Amanatext_State;
  text: Scalars['String']['output'];
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  version?: Maybe<AmanaVersionEntityResponse>;
};

export type AmanaTextEntity = {
  __typename?: 'AmanaTextEntity';
  attributes?: Maybe<AmanaText>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type AmanaTextEntityResponse = {
  __typename?: 'AmanaTextEntityResponse';
  data?: Maybe<AmanaTextEntity>;
};

export type AmanaTextEntityResponseCollection = {
  __typename?: 'AmanaTextEntityResponseCollection';
  data: Array<AmanaTextEntity>;
  meta: ResponseCollectionMeta;
};

export type AmanaTextFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<AmanaTextFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  key?: InputMaybe<StringFilterInput>;
  lang?: InputMaybe<StringFilterInput>;
  lockedAt?: InputMaybe<DateTimeFilterInput>;
  not?: InputMaybe<AmanaTextFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<AmanaTextFiltersInput>>>;
  parts?: InputMaybe<JsonFilterInput>;
  source?: InputMaybe<StringFilterInput>;
  state?: InputMaybe<StringFilterInput>;
  text?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  version?: InputMaybe<AmanaVersionFiltersInput>;
};

export type AmanaTextInput = {
  key?: InputMaybe<Scalars['String']['input']>;
  lang?: InputMaybe<Scalars['String']['input']>;
  lockedAt?: InputMaybe<Scalars['DateTime']['input']>;
  parts?: InputMaybe<Scalars['JSON']['input']>;
  source?: InputMaybe<Enum_Amanatext_Source>;
  state?: InputMaybe<Enum_Amanatext_State>;
  text?: InputMaybe<Scalars['String']['input']>;
  version?: InputMaybe<Scalars['ID']['input']>;
};

export type AmanaVersion = {
  __typename?: 'AmanaVersion';
  clause: Scalars['Int']['output'];
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  intentions?: Maybe<AmanaIntentionRelationResponseCollection>;
  key: Scalars['String']['output'];
  lockedAt?: Maybe<Scalars['DateTime']['output']>;
  number?: Maybe<Scalars['Int']['output']>;
  previous?: Maybe<AmanaVersionEntityResponse>;
  state: Enum_Amanaversion_State;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};


export type AmanaVersionIntentionsArgs = {
  filters?: InputMaybe<AmanaIntentionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type AmanaVersionEntity = {
  __typename?: 'AmanaVersionEntity';
  attributes?: Maybe<AmanaVersion>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type AmanaVersionEntityResponse = {
  __typename?: 'AmanaVersionEntityResponse';
  data?: Maybe<AmanaVersionEntity>;
};

export type AmanaVersionEntityResponseCollection = {
  __typename?: 'AmanaVersionEntityResponseCollection';
  data: Array<AmanaVersionEntity>;
  meta: ResponseCollectionMeta;
};

export type AmanaVersionFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<AmanaVersionFiltersInput>>>;
  clause?: InputMaybe<IntFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  intentions?: InputMaybe<AmanaIntentionFiltersInput>;
  key?: InputMaybe<StringFilterInput>;
  lockedAt?: InputMaybe<DateTimeFilterInput>;
  not?: InputMaybe<AmanaVersionFiltersInput>;
  number?: InputMaybe<IntFilterInput>;
  or?: InputMaybe<Array<InputMaybe<AmanaVersionFiltersInput>>>;
  previous?: InputMaybe<AmanaVersionFiltersInput>;
  state?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type AmanaVersionInput = {
  clause?: InputMaybe<Scalars['Int']['input']>;
  intentions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  key?: InputMaybe<Scalars['String']['input']>;
  lockedAt?: InputMaybe<Scalars['DateTime']['input']>;
  number?: InputMaybe<Scalars['Int']['input']>;
  previous?: InputMaybe<Scalars['ID']['input']>;
  state?: InputMaybe<Enum_Amanaversion_State>;
};

export type ApiKey = {
  __typename?: 'ApiKey';
  allowed_origins?: Maybe<Scalars['JSON']['output']>;
  callback_url?: Maybe<Scalars['String']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  env?: Maybe<Enum_Apikey_Env>;
  expiresAt?: Maybe<Scalars['DateTime']['output']>;
  key_hash?: Maybe<Scalars['String']['output']>;
  key_prefix?: Maybe<Scalars['String']['output']>;
  lastUsedAt?: Maybe<Scalars['DateTime']['output']>;
  name?: Maybe<Scalars['String']['output']>;
  project?: Maybe<ProjectEntityResponse>;
  quotaPerDay?: Maybe<Scalars['Int']['output']>;
  revoked?: Maybe<Scalars['Boolean']['output']>;
  scopes?: Maybe<Scalars['JSON']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
  webhook_events?: Maybe<Scalars['JSON']['output']>;
};

export type ApiKeyEntity = {
  __typename?: 'ApiKeyEntity';
  attributes?: Maybe<ApiKey>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type ApiKeyEntityResponse = {
  __typename?: 'ApiKeyEntityResponse';
  data?: Maybe<ApiKeyEntity>;
};

export type ApiKeyEntityResponseCollection = {
  __typename?: 'ApiKeyEntityResponseCollection';
  data: Array<ApiKeyEntity>;
  meta: ResponseCollectionMeta;
};

export type ApiKeyFiltersInput = {
  allowed_origins?: InputMaybe<JsonFilterInput>;
  and?: InputMaybe<Array<InputMaybe<ApiKeyFiltersInput>>>;
  callback_url?: InputMaybe<StringFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  env?: InputMaybe<StringFilterInput>;
  expiresAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  key_hash?: InputMaybe<StringFilterInput>;
  key_prefix?: InputMaybe<StringFilterInput>;
  lastUsedAt?: InputMaybe<DateTimeFilterInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<ApiKeyFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ApiKeyFiltersInput>>>;
  project?: InputMaybe<ProjectFiltersInput>;
  quotaPerDay?: InputMaybe<IntFilterInput>;
  revoked?: InputMaybe<BooleanFilterInput>;
  scopes?: InputMaybe<JsonFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
  webhook_events?: InputMaybe<JsonFilterInput>;
};

export type ApiKeyInput = {
  allowed_origins?: InputMaybe<Scalars['JSON']['input']>;
  callback_url?: InputMaybe<Scalars['String']['input']>;
  env?: InputMaybe<Enum_Apikey_Env>;
  expiresAt?: InputMaybe<Scalars['DateTime']['input']>;
  key_hash?: InputMaybe<Scalars['String']['input']>;
  key_prefix?: InputMaybe<Scalars['String']['input']>;
  lastUsedAt?: InputMaybe<Scalars['DateTime']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  quotaPerDay?: InputMaybe<Scalars['Int']['input']>;
  revoked?: InputMaybe<Scalars['Boolean']['input']>;
  scopes?: InputMaybe<Scalars['JSON']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
  webhook_events?: InputMaybe<Scalars['JSON']['input']>;
};

export type ApiKeyRelationResponseCollection = {
  __typename?: 'ApiKeyRelationResponseCollection';
  data: Array<ApiKeyEntity>;
};

export type Argument = {
  __typename?: 'Argument';
  arguments?: Maybe<ArgumentRelationResponseCollection>;
  authorEmail?: Maybe<Scalars['String']['output']>;
  authorExternalId?: Maybe<Scalars['String']['output']>;
  authorName?: Maybe<Scalars['String']['output']>;
  authorType?: Maybe<Enum_Argument_Authortype>;
  body?: Maybe<Scalars['String']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  negotiation?: Maybe<NegotiationEntityResponse>;
  parent?: Maybe<ArgumentEntityResponse>;
  position?: Maybe<PositionEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  stance?: Maybe<Enum_Argument_Stance>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  voters?: Maybe<Scalars['JSON']['output']>;
  votes?: Maybe<Scalars['Int']['output']>;
};


export type ArgumentArgumentsArgs = {
  filters?: InputMaybe<ArgumentFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type ArgumentEntity = {
  __typename?: 'ArgumentEntity';
  attributes?: Maybe<Argument>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type ArgumentEntityResponse = {
  __typename?: 'ArgumentEntityResponse';
  data?: Maybe<ArgumentEntity>;
};

export type ArgumentEntityResponseCollection = {
  __typename?: 'ArgumentEntityResponseCollection';
  data: Array<ArgumentEntity>;
  meta: ResponseCollectionMeta;
};

export type ArgumentFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ArgumentFiltersInput>>>;
  arguments?: InputMaybe<ArgumentFiltersInput>;
  authorEmail?: InputMaybe<StringFilterInput>;
  authorExternalId?: InputMaybe<StringFilterInput>;
  authorName?: InputMaybe<StringFilterInput>;
  authorType?: InputMaybe<StringFilterInput>;
  body?: InputMaybe<StringFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  negotiation?: InputMaybe<NegotiationFiltersInput>;
  not?: InputMaybe<ArgumentFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ArgumentFiltersInput>>>;
  parent?: InputMaybe<ArgumentFiltersInput>;
  position?: InputMaybe<PositionFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  stance?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  voters?: InputMaybe<JsonFilterInput>;
  votes?: InputMaybe<IntFilterInput>;
};

export type ArgumentInput = {
  arguments?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  authorEmail?: InputMaybe<Scalars['String']['input']>;
  authorExternalId?: InputMaybe<Scalars['String']['input']>;
  authorName?: InputMaybe<Scalars['String']['input']>;
  authorType?: InputMaybe<Enum_Argument_Authortype>;
  body?: InputMaybe<Scalars['String']['input']>;
  negotiation?: InputMaybe<Scalars['ID']['input']>;
  parent?: InputMaybe<Scalars['ID']['input']>;
  position?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  stance?: InputMaybe<Enum_Argument_Stance>;
  voters?: InputMaybe<Scalars['JSON']['input']>;
  votes?: InputMaybe<Scalars['Int']['input']>;
};

export type ArgumentRelationResponseCollection = {
  __typename?: 'ArgumentRelationResponseCollection';
  data: Array<ArgumentEntity>;
};

export type Ask = {
  __typename?: 'Ask';
  archived?: Maybe<Scalars['Boolean']['output']>;
  chat?: Maybe<Array<Maybe<ComponentProjectsVots>>>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  forums?: Maybe<ForumRelationResponseCollection>;
  lapsedAt?: Maybe<Scalars['DateTime']['output']>;
  negopendmissions?: Maybe<NegopendmissionRelationResponseCollection>;
  open_mission?: Maybe<OpenMissionEntityResponse>;
  partofs?: Maybe<PartofRelationResponseCollection>;
  project?: Maybe<ProjectEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  shiftsMax?: Maybe<Scalars['Int']['output']>;
  shiftsMin?: Maybe<Scalars['Int']['output']>;
  timegrama?: Maybe<TimegramaEntityResponse>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
  vots?: Maybe<Array<Maybe<ComponentProjectsVots>>>;
};


export type AskChatArgs = {
  filters?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type AskForumsArgs = {
  filters?: InputMaybe<ForumFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type AskNegopendmissionsArgs = {
  filters?: InputMaybe<NegopendmissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type AskPartofsArgs = {
  filters?: InputMaybe<PartofFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type AskVotsArgs = {
  filters?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type AskEntity = {
  __typename?: 'AskEntity';
  attributes?: Maybe<Ask>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type AskEntityResponse = {
  __typename?: 'AskEntityResponse';
  data?: Maybe<AskEntity>;
};

export type AskEntityResponseCollection = {
  __typename?: 'AskEntityResponseCollection';
  data: Array<AskEntity>;
  meta: ResponseCollectionMeta;
};

export type AskFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<AskFiltersInput>>>;
  archived?: InputMaybe<BooleanFilterInput>;
  chat?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  forums?: InputMaybe<ForumFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  lapsedAt?: InputMaybe<DateTimeFilterInput>;
  negopendmissions?: InputMaybe<NegopendmissionFiltersInput>;
  not?: InputMaybe<AskFiltersInput>;
  open_mission?: InputMaybe<OpenMissionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<AskFiltersInput>>>;
  partofs?: InputMaybe<PartofFiltersInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  shiftsMax?: InputMaybe<IntFilterInput>;
  shiftsMin?: InputMaybe<IntFilterInput>;
  timegrama?: InputMaybe<TimegramaFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
  vots?: InputMaybe<ComponentProjectsVotsFiltersInput>;
};

export type AskInput = {
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  chat?: InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>;
  forums?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  lapsedAt?: InputMaybe<Scalars['DateTime']['input']>;
  negopendmissions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  open_mission?: InputMaybe<Scalars['ID']['input']>;
  partofs?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  project?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  shiftsMax?: InputMaybe<Scalars['Int']['input']>;
  shiftsMin?: InputMaybe<Scalars['Int']['input']>;
  timegrama?: InputMaybe<Scalars['ID']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
  vots?: InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>;
};

export type AskRelationResponseCollection = {
  __typename?: 'AskRelationResponseCollection';
  data: Array<AskEntity>;
};

export type Askm = {
  __typename?: 'Askm';
  archived: Scalars['Boolean']['output'];
  as_project?: Maybe<ProjectEntityResponse>;
  chat?: Maybe<Array<Maybe<ComponentProjectsVots>>>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  forum?: Maybe<ForumEntityResponse>;
  isSelfProposal?: Maybe<Scalars['Boolean']['output']>;
  nego_mashes?: Maybe<NegoMashRelationResponseCollection>;
  open_mashaabim?: Maybe<OpenMashaabimEntityResponse>;
  partofs?: Maybe<PartofRelationResponseCollection>;
  pendingMainVote?: Maybe<Scalars['Boolean']['output']>;
  pmash?: Maybe<PmashEntityResponse>;
  project?: Maybe<ProjectEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  sp?: Maybe<SpEntityResponse>;
  timegrama?: Maybe<TimegramaEntityResponse>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
  vots?: Maybe<Array<Maybe<ComponentProjectsVots>>>;
};


export type AskmChatArgs = {
  filters?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type AskmNego_MashesArgs = {
  filters?: InputMaybe<NegoMashFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type AskmPartofsArgs = {
  filters?: InputMaybe<PartofFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type AskmVotsArgs = {
  filters?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type AskmEntity = {
  __typename?: 'AskmEntity';
  attributes?: Maybe<Askm>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type AskmEntityResponse = {
  __typename?: 'AskmEntityResponse';
  data?: Maybe<AskmEntity>;
};

export type AskmEntityResponseCollection = {
  __typename?: 'AskmEntityResponseCollection';
  data: Array<AskmEntity>;
  meta: ResponseCollectionMeta;
};

export type AskmFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<AskmFiltersInput>>>;
  archived?: InputMaybe<BooleanFilterInput>;
  as_project?: InputMaybe<ProjectFiltersInput>;
  chat?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  forum?: InputMaybe<ForumFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  isSelfProposal?: InputMaybe<BooleanFilterInput>;
  nego_mashes?: InputMaybe<NegoMashFiltersInput>;
  not?: InputMaybe<AskmFiltersInput>;
  open_mashaabim?: InputMaybe<OpenMashaabimFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<AskmFiltersInput>>>;
  partofs?: InputMaybe<PartofFiltersInput>;
  pendingMainVote?: InputMaybe<BooleanFilterInput>;
  pmash?: InputMaybe<PmashFiltersInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  sp?: InputMaybe<SpFiltersInput>;
  timegrama?: InputMaybe<TimegramaFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
  vots?: InputMaybe<ComponentProjectsVotsFiltersInput>;
};

export type AskmInput = {
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  as_project?: InputMaybe<Scalars['ID']['input']>;
  chat?: InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>;
  forum?: InputMaybe<Scalars['ID']['input']>;
  isSelfProposal?: InputMaybe<Scalars['Boolean']['input']>;
  nego_mashes?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  open_mashaabim?: InputMaybe<Scalars['ID']['input']>;
  partofs?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pendingMainVote?: InputMaybe<Scalars['Boolean']['input']>;
  pmash?: InputMaybe<Scalars['ID']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  sp?: InputMaybe<Scalars['ID']['input']>;
  timegrama?: InputMaybe<Scalars['ID']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
  vots?: InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>;
};

export type AskmRelationResponseCollection = {
  __typename?: 'AskmRelationResponseCollection';
  data: Array<AskmEntity>;
};

export type Askwant = {
  __typename?: 'Askwant';
  archived?: Maybe<Scalars['Boolean']['output']>;
  chat?: Maybe<Array<Maybe<ComponentProjectsChatre>>>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  forum?: Maybe<ForumEntityResponse>;
  project?: Maybe<ProjectEntityResponse>;
  sheirut?: Maybe<SheirutEntityResponse>;
  timegrama?: Maybe<TimegramaEntityResponse>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
  vots?: Maybe<Array<Maybe<ComponentProjectsVots>>>;
};


export type AskwantChatArgs = {
  filters?: InputMaybe<ComponentProjectsChatreFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type AskwantVotsArgs = {
  filters?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type AskwantEntity = {
  __typename?: 'AskwantEntity';
  attributes?: Maybe<Askwant>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type AskwantEntityResponse = {
  __typename?: 'AskwantEntityResponse';
  data?: Maybe<AskwantEntity>;
};

export type AskwantEntityResponseCollection = {
  __typename?: 'AskwantEntityResponseCollection';
  data: Array<AskwantEntity>;
  meta: ResponseCollectionMeta;
};

export type AskwantFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<AskwantFiltersInput>>>;
  archived?: InputMaybe<BooleanFilterInput>;
  chat?: InputMaybe<ComponentProjectsChatreFiltersInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  forum?: InputMaybe<ForumFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  not?: InputMaybe<AskwantFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<AskwantFiltersInput>>>;
  project?: InputMaybe<ProjectFiltersInput>;
  sheirut?: InputMaybe<SheirutFiltersInput>;
  timegrama?: InputMaybe<TimegramaFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
  vots?: InputMaybe<ComponentProjectsVotsFiltersInput>;
};

export type AskwantInput = {
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  chat?: InputMaybe<Array<InputMaybe<ComponentProjectsChatreInput>>>;
  forum?: InputMaybe<Scalars['ID']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  sheirut?: InputMaybe<Scalars['ID']['input']>;
  timegrama?: InputMaybe<Scalars['ID']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
  vots?: InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>;
};

export type AskwantRelationResponseCollection = {
  __typename?: 'AskwantRelationResponseCollection';
  data: Array<AskwantEntity>;
};

export type AssistantSession = {
  __typename?: 'AssistantSession';
  appliedAt?: Maybe<Scalars['DateTime']['output']>;
  chezin?: Maybe<ChezinEntityResponse>;
  claimExpiresAt?: Maybe<Scalars['DateTime']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  kind: Enum_Assistantsession_Kind;
  lang?: Maybe<Scalars['String']['output']>;
  project?: Maybe<ProjectEntityResponse>;
  ratson?: Maybe<RatsonEntityResponse>;
  revisions?: Maybe<Scalars['JSON']['output']>;
  shareExpiresAt?: Maybe<Scalars['DateTime']['output']>;
  sourceText?: Maybe<Scalars['String']['output']>;
  startedVia?: Maybe<Enum_Assistantsession_Startedvia>;
  state?: Maybe<Scalars['JSON']['output']>;
  status?: Maybe<Enum_Assistantsession_Status>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  user?: Maybe<UsersPermissionsUserEntityResponse>;
  version?: Maybe<Scalars['Int']['output']>;
};

export type AssistantSessionEntity = {
  __typename?: 'AssistantSessionEntity';
  attributes?: Maybe<AssistantSession>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type AssistantSessionEntityResponse = {
  __typename?: 'AssistantSessionEntityResponse';
  data?: Maybe<AssistantSessionEntity>;
};

export type AssistantSessionEntityResponseCollection = {
  __typename?: 'AssistantSessionEntityResponseCollection';
  data: Array<AssistantSessionEntity>;
  meta: ResponseCollectionMeta;
};

export type AssistantSessionFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<AssistantSessionFiltersInput>>>;
  appliedAt?: InputMaybe<DateTimeFilterInput>;
  chezin?: InputMaybe<ChezinFiltersInput>;
  claimEmail?: InputMaybe<StringFilterInput>;
  claimExpiresAt?: InputMaybe<DateTimeFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  kind?: InputMaybe<StringFilterInput>;
  lang?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<AssistantSessionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<AssistantSessionFiltersInput>>>;
  project?: InputMaybe<ProjectFiltersInput>;
  ratson?: InputMaybe<RatsonFiltersInput>;
  revisions?: InputMaybe<JsonFilterInput>;
  shareExpiresAt?: InputMaybe<DateTimeFilterInput>;
  shareKey?: InputMaybe<StringFilterInput>;
  sourceText?: InputMaybe<StringFilterInput>;
  startedVia?: InputMaybe<StringFilterInput>;
  state?: InputMaybe<JsonFilterInput>;
  status?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  user?: InputMaybe<UsersPermissionsUserFiltersInput>;
  version?: InputMaybe<IntFilterInput>;
};

export type AssistantSessionInput = {
  appliedAt?: InputMaybe<Scalars['DateTime']['input']>;
  chezin?: InputMaybe<Scalars['ID']['input']>;
  claimEmail?: InputMaybe<Scalars['String']['input']>;
  claimExpiresAt?: InputMaybe<Scalars['DateTime']['input']>;
  kind?: InputMaybe<Enum_Assistantsession_Kind>;
  lang?: InputMaybe<Scalars['String']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  ratson?: InputMaybe<Scalars['ID']['input']>;
  revisions?: InputMaybe<Scalars['JSON']['input']>;
  shareExpiresAt?: InputMaybe<Scalars['DateTime']['input']>;
  shareKey?: InputMaybe<Scalars['String']['input']>;
  sourceText?: InputMaybe<Scalars['String']['input']>;
  startedVia?: InputMaybe<Enum_Assistantsession_Startedvia>;
  state?: InputMaybe<Scalars['JSON']['input']>;
  status?: InputMaybe<Enum_Assistantsession_Status>;
  user?: InputMaybe<Scalars['ID']['input']>;
  version?: InputMaybe<Scalars['Int']['input']>;
};

export type AssistantSessionRelationResponseCollection = {
  __typename?: 'AssistantSessionRelationResponseCollection';
  data: Array<AssistantSessionEntity>;
};

export type Bakasha = {
  __typename?: 'Bakasha';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  furfiled?: Maybe<Scalars['Boolean']['output']>;
  mashaabim?: Maybe<MashaabimEntityResponse>;
  matanot?: Maybe<MatanotEntityResponse>;
  name?: Maybe<Scalars['String']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type BakashaEntity = {
  __typename?: 'BakashaEntity';
  attributes?: Maybe<Bakasha>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type BakashaEntityResponse = {
  __typename?: 'BakashaEntityResponse';
  data?: Maybe<BakashaEntity>;
};

export type BakashaEntityResponseCollection = {
  __typename?: 'BakashaEntityResponseCollection';
  data: Array<BakashaEntity>;
  meta: ResponseCollectionMeta;
};

export type BakashaFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<BakashaFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  furfiled?: InputMaybe<BooleanFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  mashaabim?: InputMaybe<MashaabimFiltersInput>;
  matanot?: InputMaybe<MatanotFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<BakashaFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<BakashaFiltersInput>>>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type BakashaInput = {
  furfiled?: InputMaybe<Scalars['Boolean']['input']>;
  mashaabim?: InputMaybe<Scalars['ID']['input']>;
  matanot?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
};

export type BakashaRelationResponseCollection = {
  __typename?: 'BakashaRelationResponseCollection';
  data: Array<BakashaEntity>;
};

export type BooleanFilterInput = {
  and?: InputMaybe<Array<InputMaybe<Scalars['Boolean']['input']>>>;
  between?: InputMaybe<Array<InputMaybe<Scalars['Boolean']['input']>>>;
  contains?: InputMaybe<Scalars['Boolean']['input']>;
  containsi?: InputMaybe<Scalars['Boolean']['input']>;
  endsWith?: InputMaybe<Scalars['Boolean']['input']>;
  eq?: InputMaybe<Scalars['Boolean']['input']>;
  eqi?: InputMaybe<Scalars['Boolean']['input']>;
  gt?: InputMaybe<Scalars['Boolean']['input']>;
  gte?: InputMaybe<Scalars['Boolean']['input']>;
  in?: InputMaybe<Array<InputMaybe<Scalars['Boolean']['input']>>>;
  lt?: InputMaybe<Scalars['Boolean']['input']>;
  lte?: InputMaybe<Scalars['Boolean']['input']>;
  ne?: InputMaybe<Scalars['Boolean']['input']>;
  nei?: InputMaybe<Scalars['Boolean']['input']>;
  not?: InputMaybe<BooleanFilterInput>;
  notContains?: InputMaybe<Scalars['Boolean']['input']>;
  notContainsi?: InputMaybe<Scalars['Boolean']['input']>;
  notIn?: InputMaybe<Array<InputMaybe<Scalars['Boolean']['input']>>>;
  notNull?: InputMaybe<Scalars['Boolean']['input']>;
  null?: InputMaybe<Scalars['Boolean']['input']>;
  or?: InputMaybe<Array<InputMaybe<Scalars['Boolean']['input']>>>;
  startsWith?: InputMaybe<Scalars['Boolean']['input']>;
};

export type Category = {
  __typename?: 'Category';
  active?: Maybe<Scalars['Boolean']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  description?: Maybe<Scalars['String']['output']>;
  image?: Maybe<UploadFileEntityResponse>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<CategoryRelationResponseCollection>;
  matanots?: Maybe<MatanotRelationResponseCollection>;
  name?: Maybe<Scalars['String']['output']>;
  parent?: Maybe<CategoryEntityResponse>;
  position?: Maybe<Scalars['Int']['output']>;
  project?: Maybe<ProjectEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  ratsons?: Maybe<RatsonRelationResponseCollection>;
  sheiruts?: Maybe<SheirutRelationResponseCollection>;
  slug?: Maybe<Scalars['String']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};


export type CategoryLocalizationsArgs = {
  filters?: InputMaybe<CategoryFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type CategoryMatanotsArgs = {
  filters?: InputMaybe<MatanotFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type CategoryRatsonsArgs = {
  filters?: InputMaybe<RatsonFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type CategorySheirutsArgs = {
  filters?: InputMaybe<SheirutFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type CategoryEntity = {
  __typename?: 'CategoryEntity';
  attributes?: Maybe<Category>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type CategoryEntityResponse = {
  __typename?: 'CategoryEntityResponse';
  data?: Maybe<CategoryEntity>;
};

export type CategoryEntityResponseCollection = {
  __typename?: 'CategoryEntityResponseCollection';
  data: Array<CategoryEntity>;
  meta: ResponseCollectionMeta;
};

export type CategoryFiltersInput = {
  active?: InputMaybe<BooleanFilterInput>;
  and?: InputMaybe<Array<InputMaybe<CategoryFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  description?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<CategoryFiltersInput>;
  matanots?: InputMaybe<MatanotFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<CategoryFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<CategoryFiltersInput>>>;
  parent?: InputMaybe<CategoryFiltersInput>;
  position?: InputMaybe<IntFilterInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  ratsons?: InputMaybe<RatsonFiltersInput>;
  sheiruts?: InputMaybe<SheirutFiltersInput>;
  slug?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type CategoryInput = {
  active?: InputMaybe<Scalars['Boolean']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  image?: InputMaybe<Scalars['ID']['input']>;
  matanots?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  name?: InputMaybe<Scalars['String']['input']>;
  parent?: InputMaybe<Scalars['ID']['input']>;
  position?: InputMaybe<Scalars['Int']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  ratsons?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sheiruts?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  slug?: InputMaybe<Scalars['String']['input']>;
};

export type CategoryRelationResponseCollection = {
  __typename?: 'CategoryRelationResponseCollection';
  data: Array<CategoryEntity>;
};

export type Chezin = {
  __typename?: 'Chezin';
  assistant_sessions?: Maybe<AssistantSessionRelationResponseCollection>;
  countries?: Maybe<CuntryRelationResponseCollection>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  deffinitions?: Maybe<DeffinitionRelationResponseCollection>;
  email: Scalars['String']['output'];
  fullAgreement?: Maybe<Scalars['Boolean']['output']>;
  invitedBy?: Maybe<Scalars['String']['output']>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<ChezinRelationResponseCollection>;
  myQuotes?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  noMail?: Maybe<Scalars['Boolean']['output']>;
  noOpHours?: Maybe<Scalars['Float']['output']>;
  phoneNumber?: Maybe<Scalars['String']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  shekelsPerHoure?: Maybe<Scalars['Float']['output']>;
  signupLang?: Maybe<Scalars['String']['output']>;
  signupNudgeAt?: Maybe<Scalars['DateTime']['output']>;
  source?: Maybe<Scalars['String']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
};


export type ChezinAssistant_SessionsArgs = {
  filters?: InputMaybe<AssistantSessionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ChezinCountriesArgs = {
  filters?: InputMaybe<CuntryFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ChezinDeffinitionsArgs = {
  filters?: InputMaybe<DeffinitionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ChezinLocalizationsArgs = {
  filters?: InputMaybe<ChezinFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type ChezinEntity = {
  __typename?: 'ChezinEntity';
  attributes?: Maybe<Chezin>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type ChezinEntityResponse = {
  __typename?: 'ChezinEntityResponse';
  data?: Maybe<ChezinEntity>;
};

export type ChezinEntityResponseCollection = {
  __typename?: 'ChezinEntityResponseCollection';
  data: Array<ChezinEntity>;
  meta: ResponseCollectionMeta;
};

export type ChezinFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ChezinFiltersInput>>>;
  assistant_sessions?: InputMaybe<AssistantSessionFiltersInput>;
  countries?: InputMaybe<CuntryFiltersInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  deffinitions?: InputMaybe<DeffinitionFiltersInput>;
  email?: InputMaybe<StringFilterInput>;
  fullAgreement?: InputMaybe<BooleanFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  invitedBy?: InputMaybe<StringFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<ChezinFiltersInput>;
  myQuotes?: InputMaybe<StringFilterInput>;
  name?: InputMaybe<StringFilterInput>;
  noMail?: InputMaybe<BooleanFilterInput>;
  noOpHours?: InputMaybe<FloatFilterInput>;
  not?: InputMaybe<ChezinFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ChezinFiltersInput>>>;
  phoneNumber?: InputMaybe<StringFilterInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  shekelsPerHoure?: InputMaybe<FloatFilterInput>;
  signupLang?: InputMaybe<StringFilterInput>;
  signupNudgeAt?: InputMaybe<DateTimeFilterInput>;
  source?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type ChezinInput = {
  assistant_sessions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  countries?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  deffinitions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  email?: InputMaybe<Scalars['String']['input']>;
  fullAgreement?: InputMaybe<Scalars['Boolean']['input']>;
  invitedBy?: InputMaybe<Scalars['String']['input']>;
  myQuotes?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  noMail?: InputMaybe<Scalars['Boolean']['input']>;
  noOpHours?: InputMaybe<Scalars['Float']['input']>;
  phoneNumber?: InputMaybe<Scalars['String']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  shekelsPerHoure?: InputMaybe<Scalars['Float']['input']>;
  signupLang?: InputMaybe<Scalars['String']['input']>;
  signupNudgeAt?: InputMaybe<Scalars['DateTime']['input']>;
  source?: InputMaybe<Scalars['String']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
};

export type ChezinRelationResponseCollection = {
  __typename?: 'ChezinRelationResponseCollection';
  data: Array<ChezinEntity>;
};

export type Clause = {
  __typename?: 'Clause';
  authorExternalId?: Maybe<Scalars['String']['output']>;
  authorType?: Maybe<Enum_Clause_Authortype>;
  body?: Maybe<Scalars['String']['output']>;
  confirmedByAuthor?: Maybe<Scalars['Boolean']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  issue?: Maybe<IssueEntityResponse>;
  negotiation?: Maybe<NegotiationEntityResponse>;
  origin?: Maybe<Enum_Clause_Origin>;
  position?: Maybe<PositionEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  stanceValue?: Maybe<Scalars['Float']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type ClauseEntity = {
  __typename?: 'ClauseEntity';
  attributes?: Maybe<Clause>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type ClauseEntityResponse = {
  __typename?: 'ClauseEntityResponse';
  data?: Maybe<ClauseEntity>;
};

export type ClauseEntityResponseCollection = {
  __typename?: 'ClauseEntityResponseCollection';
  data: Array<ClauseEntity>;
  meta: ResponseCollectionMeta;
};

export type ClauseFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ClauseFiltersInput>>>;
  authorExternalId?: InputMaybe<StringFilterInput>;
  authorType?: InputMaybe<StringFilterInput>;
  body?: InputMaybe<StringFilterInput>;
  confirmedByAuthor?: InputMaybe<BooleanFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  issue?: InputMaybe<IssueFiltersInput>;
  negotiation?: InputMaybe<NegotiationFiltersInput>;
  not?: InputMaybe<ClauseFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ClauseFiltersInput>>>;
  origin?: InputMaybe<StringFilterInput>;
  position?: InputMaybe<PositionFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  stanceValue?: InputMaybe<FloatFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type ClauseInput = {
  authorExternalId?: InputMaybe<Scalars['String']['input']>;
  authorType?: InputMaybe<Enum_Clause_Authortype>;
  body?: InputMaybe<Scalars['String']['input']>;
  confirmedByAuthor?: InputMaybe<Scalars['Boolean']['input']>;
  issue?: InputMaybe<Scalars['ID']['input']>;
  negotiation?: InputMaybe<Scalars['ID']['input']>;
  origin?: InputMaybe<Enum_Clause_Origin>;
  position?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  stanceValue?: InputMaybe<Scalars['Float']['input']>;
};

export type ClauseRelationResponseCollection = {
  __typename?: 'ClauseRelationResponseCollection';
  data: Array<ClauseEntity>;
};

export type ComponentDesisionEditPend = {
  __typename?: 'ComponentDesisionEditPend';
  descrip?: Maybe<Scalars['String']['output']>;
  hearotMeyuchadot?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  name?: Maybe<Scalars['String']['output']>;
  noofhours?: Maybe<Scalars['Float']['output']>;
  perhour?: Maybe<Scalars['Float']['output']>;
  skills?: Maybe<SkillEntityResponse>;
  sqadualed?: Maybe<Scalars['DateTime']['output']>;
  tafkidims?: Maybe<TafkidimEntityResponse>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
  work_ways?: Maybe<WorkWayEntityResponse>;
};

export type ComponentDesisionNegoarch = {
  __typename?: 'ComponentDesisionNegoarch';
  bom?: Maybe<Scalars['JSON']['output']>;
  descrip?: Maybe<Scalars['String']['output']>;
  effectiveFrom?: Maybe<Scalars['DateTime']['output']>;
  hm?: Maybe<Scalars['Float']['output']>;
  hoursOutcome?: Maybe<Enum_Componentdesisionnegoarch_Hoursoutcome>;
  hoursToCredit?: Maybe<Scalars['Float']['output']>;
  howMany?: Maybe<Scalars['Int']['output']>;
  id: Scalars['ID']['output'];
  kindOf?: Maybe<Enum_Componentdesisionnegoarch_Kindof>;
  mode?: Maybe<Enum_Componentdesisionnegoarch_Mode>;
  name?: Maybe<Scalars['String']['output']>;
  ordern?: Maybe<Scalars['Int']['output']>;
  price?: Maybe<Scalars['Float']['output']>;
  proposedBy?: Maybe<UsersPermissionsUserEntityResponse>;
  shiftPattern?: Maybe<Scalars['JSON']['output']>;
  shiftsMax?: Maybe<Scalars['Int']['output']>;
  shiftsMin?: Maybe<Scalars['Int']['output']>;
  sqadualed?: Maybe<Scalars['DateTime']['output']>;
  sqadualedf?: Maybe<Scalars['DateTime']['output']>;
  transferTo?: Maybe<MesimabetahalichEntityResponse>;
  variants?: Maybe<Scalars['JSON']['output']>;
  why?: Maybe<Scalars['String']['output']>;
  zman?: Maybe<Scalars['DateTime']['output']>;
};

export type ComponentDesisionNegoarchFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentDesisionNegoarchFiltersInput>>>;
  bom?: InputMaybe<JsonFilterInput>;
  descrip?: InputMaybe<StringFilterInput>;
  effectiveFrom?: InputMaybe<DateTimeFilterInput>;
  hm?: InputMaybe<FloatFilterInput>;
  hoursOutcome?: InputMaybe<StringFilterInput>;
  hoursToCredit?: InputMaybe<FloatFilterInput>;
  howMany?: InputMaybe<IntFilterInput>;
  kindOf?: InputMaybe<StringFilterInput>;
  mode?: InputMaybe<StringFilterInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<ComponentDesisionNegoarchFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentDesisionNegoarchFiltersInput>>>;
  ordern?: InputMaybe<IntFilterInput>;
  price?: InputMaybe<FloatFilterInput>;
  proposedBy?: InputMaybe<UsersPermissionsUserFiltersInput>;
  shiftPattern?: InputMaybe<JsonFilterInput>;
  shiftsMax?: InputMaybe<IntFilterInput>;
  shiftsMin?: InputMaybe<IntFilterInput>;
  sqadualed?: InputMaybe<DateTimeFilterInput>;
  sqadualedf?: InputMaybe<DateTimeFilterInput>;
  transferTo?: InputMaybe<MesimabetahalichFiltersInput>;
  variants?: InputMaybe<JsonFilterInput>;
  why?: InputMaybe<StringFilterInput>;
  zman?: InputMaybe<DateTimeFilterInput>;
};

export type ComponentDesisionNegoarchInput = {
  bom?: InputMaybe<Scalars['JSON']['input']>;
  descrip?: InputMaybe<Scalars['String']['input']>;
  effectiveFrom?: InputMaybe<Scalars['DateTime']['input']>;
  hm?: InputMaybe<Scalars['Float']['input']>;
  hoursOutcome?: InputMaybe<Enum_Componentdesisionnegoarch_Hoursoutcome>;
  hoursToCredit?: InputMaybe<Scalars['Float']['input']>;
  howMany?: InputMaybe<Scalars['Int']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  kindOf?: InputMaybe<Enum_Componentdesisionnegoarch_Kindof>;
  mode?: InputMaybe<Enum_Componentdesisionnegoarch_Mode>;
  name?: InputMaybe<Scalars['String']['input']>;
  ordern?: InputMaybe<Scalars['Int']['input']>;
  price?: InputMaybe<Scalars['Float']['input']>;
  proposedBy?: InputMaybe<Scalars['ID']['input']>;
  shiftPattern?: InputMaybe<Scalars['JSON']['input']>;
  shiftsMax?: InputMaybe<Scalars['Int']['input']>;
  shiftsMin?: InputMaybe<Scalars['Int']['input']>;
  sqadualed?: InputMaybe<Scalars['DateTime']['input']>;
  sqadualedf?: InputMaybe<Scalars['DateTime']['input']>;
  transferTo?: InputMaybe<Scalars['ID']['input']>;
  variants?: InputMaybe<Scalars['JSON']['input']>;
  why?: InputMaybe<Scalars['String']['input']>;
  zman?: InputMaybe<Scalars['DateTime']['input']>;
};

export type ComponentDesisionNegodes = {
  __typename?: 'ComponentDesisionNegodes';
  des?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  pic?: Maybe<UploadFileEntityResponse>;
  richdes?: Maybe<Scalars['String']['output']>;
  text?: Maybe<Scalars['String']['output']>;
};

export type ComponentDesisionNegom = {
  __typename?: 'ComponentDesisionNegom';
  descrip?: Maybe<Scalars['String']['output']>;
  easy?: Maybe<Scalars['Float']['output']>;
  hm?: Maybe<Scalars['Float']['output']>;
  id: Scalars['ID']['output'];
  kindOf?: Maybe<Enum_Componentdesisionnegom_Kindof>;
  linkto?: Maybe<Scalars['String']['output']>;
  name?: Maybe<Scalars['String']['output']>;
  price?: Maybe<Scalars['Float']['output']>;
  spnot?: Maybe<Scalars['String']['output']>;
  sqadualed?: Maybe<Scalars['DateTime']['output']>;
  sqadualedf?: Maybe<Scalars['DateTime']['output']>;
};

export type ComponentDesisionNegopromo = {
  __typename?: 'ComponentDesisionNegopromo';
  capOrders?: Maybe<Scalars['Int']['output']>;
  capUnits?: Maybe<Scalars['Int']['output']>;
  endsAt?: Maybe<Scalars['DateTime']['output']>;
  id: Scalars['ID']['output'];
  kind?: Maybe<Enum_Componentdesisionnegopromo_Kind>;
  mode?: Maybe<Enum_Componentdesisionnegopromo_Mode>;
  name?: Maybe<Scalars['String']['output']>;
  ordern?: Maybe<Scalars['Int']['output']>;
  perOrderMax?: Maybe<Scalars['Int']['output']>;
  proposedBy?: Maybe<UsersPermissionsUserEntityResponse>;
  rule?: Maybe<Scalars['JSON']['output']>;
  scope?: Maybe<Scalars['JSON']['output']>;
  startsAt?: Maybe<Scalars['DateTime']['output']>;
  why?: Maybe<Scalars['String']['output']>;
  zman?: Maybe<Scalars['DateTime']['output']>;
};

export type ComponentDesisionNegopromoFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentDesisionNegopromoFiltersInput>>>;
  capOrders?: InputMaybe<IntFilterInput>;
  capUnits?: InputMaybe<IntFilterInput>;
  endsAt?: InputMaybe<DateTimeFilterInput>;
  kind?: InputMaybe<StringFilterInput>;
  mode?: InputMaybe<StringFilterInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<ComponentDesisionNegopromoFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentDesisionNegopromoFiltersInput>>>;
  ordern?: InputMaybe<IntFilterInput>;
  perOrderMax?: InputMaybe<IntFilterInput>;
  proposedBy?: InputMaybe<UsersPermissionsUserFiltersInput>;
  rule?: InputMaybe<JsonFilterInput>;
  scope?: InputMaybe<JsonFilterInput>;
  startsAt?: InputMaybe<DateTimeFilterInput>;
  why?: InputMaybe<StringFilterInput>;
  zman?: InputMaybe<DateTimeFilterInput>;
};

export type ComponentDesisionNegopromoInput = {
  capOrders?: InputMaybe<Scalars['Int']['input']>;
  capUnits?: InputMaybe<Scalars['Int']['input']>;
  endsAt?: InputMaybe<Scalars['DateTime']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  kind?: InputMaybe<Enum_Componentdesisionnegopromo_Kind>;
  mode?: InputMaybe<Enum_Componentdesisionnegopromo_Mode>;
  name?: InputMaybe<Scalars['String']['input']>;
  ordern?: InputMaybe<Scalars['Int']['input']>;
  perOrderMax?: InputMaybe<Scalars['Int']['input']>;
  proposedBy?: InputMaybe<Scalars['ID']['input']>;
  rule?: InputMaybe<Scalars['JSON']['input']>;
  scope?: InputMaybe<Scalars['JSON']['input']>;
  startsAt?: InputMaybe<Scalars['DateTime']['input']>;
  why?: InputMaybe<Scalars['String']['input']>;
  zman?: InputMaybe<Scalars['DateTime']['input']>;
};

export type ComponentDesisionNegostipend = {
  __typename?: 'ComponentDesisionNegostipend';
  costShare?: Maybe<Scalars['Float']['output']>;
  cycleSize?: Maybe<Scalars['Int']['output']>;
  end?: Maybe<Scalars['DateTime']['output']>;
  equityMultiplier?: Maybe<Scalars['Float']['output']>;
  id: Scalars['ID']['output'];
  mode?: Maybe<Enum_Componentdesisionnegostipend_Mode>;
  monthlyCap?: Maybe<Scalars['Float']['output']>;
  noticeCycles?: Maybe<Scalars['Int']['output']>;
  ordern?: Maybe<Scalars['Int']['output']>;
  proposedBy?: Maybe<UsersPermissionsUserEntityResponse>;
  recourse?: Maybe<Enum_Componentdesisionnegostipend_Recourse>;
  revenueTrigger?: Maybe<Scalars['Float']['output']>;
  scope?: Maybe<Enum_Componentdesisionnegostipend_Scope>;
  start?: Maybe<Scalars['DateTime']['output']>;
  stipendRate?: Maybe<Scalars['Float']['output']>;
  totalCap?: Maybe<Scalars['Float']['output']>;
  why?: Maybe<Scalars['String']['output']>;
  zman?: Maybe<Scalars['DateTime']['output']>;
};

export type ComponentDesisionNegostipendFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentDesisionNegostipendFiltersInput>>>;
  costShare?: InputMaybe<FloatFilterInput>;
  cycleSize?: InputMaybe<IntFilterInput>;
  end?: InputMaybe<DateTimeFilterInput>;
  equityMultiplier?: InputMaybe<FloatFilterInput>;
  mode?: InputMaybe<StringFilterInput>;
  monthlyCap?: InputMaybe<FloatFilterInput>;
  not?: InputMaybe<ComponentDesisionNegostipendFiltersInput>;
  noticeCycles?: InputMaybe<IntFilterInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentDesisionNegostipendFiltersInput>>>;
  ordern?: InputMaybe<IntFilterInput>;
  proposedBy?: InputMaybe<UsersPermissionsUserFiltersInput>;
  recourse?: InputMaybe<StringFilterInput>;
  revenueTrigger?: InputMaybe<FloatFilterInput>;
  scope?: InputMaybe<StringFilterInput>;
  start?: InputMaybe<DateTimeFilterInput>;
  stipendRate?: InputMaybe<FloatFilterInput>;
  totalCap?: InputMaybe<FloatFilterInput>;
  why?: InputMaybe<StringFilterInput>;
  zman?: InputMaybe<DateTimeFilterInput>;
};

export type ComponentDesisionNegostipendInput = {
  costShare?: InputMaybe<Scalars['Float']['input']>;
  cycleSize?: InputMaybe<Scalars['Int']['input']>;
  end?: InputMaybe<Scalars['DateTime']['input']>;
  equityMultiplier?: InputMaybe<Scalars['Float']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  mode?: InputMaybe<Enum_Componentdesisionnegostipend_Mode>;
  monthlyCap?: InputMaybe<Scalars['Float']['input']>;
  noticeCycles?: InputMaybe<Scalars['Int']['input']>;
  ordern?: InputMaybe<Scalars['Int']['input']>;
  proposedBy?: InputMaybe<Scalars['ID']['input']>;
  recourse?: InputMaybe<Enum_Componentdesisionnegostipend_Recourse>;
  revenueTrigger?: InputMaybe<Scalars['Float']['input']>;
  scope?: InputMaybe<Enum_Componentdesisionnegostipend_Scope>;
  start?: InputMaybe<Scalars['DateTime']['input']>;
  stipendRate?: InputMaybe<Scalars['Float']['input']>;
  totalCap?: InputMaybe<Scalars['Float']['input']>;
  why?: InputMaybe<Scalars['String']['input']>;
  zman?: InputMaybe<Scalars['DateTime']['input']>;
};

export type ComponentEventsAgendaItem = {
  __typename?: 'ComponentEventsAgendaItem';
  desc?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  minutes?: Maybe<Scalars['Int']['output']>;
  title: Scalars['String']['output'];
};

export type ComponentEventsAgendaItemFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentEventsAgendaItemFiltersInput>>>;
  desc?: InputMaybe<StringFilterInput>;
  minutes?: InputMaybe<IntFilterInput>;
  not?: InputMaybe<ComponentEventsAgendaItemFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentEventsAgendaItemFiltersInput>>>;
  title?: InputMaybe<StringFilterInput>;
};

export type ComponentEventsAgendaItemInput = {
  desc?: InputMaybe<Scalars['String']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  minutes?: InputMaybe<Scalars['Int']['input']>;
  title?: InputMaybe<Scalars['String']['input']>;
};

export type ComponentEventsFaqItem = {
  __typename?: 'ComponentEventsFaqItem';
  a: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  q: Scalars['String']['output'];
};

export type ComponentEventsFaqItemFiltersInput = {
  a?: InputMaybe<StringFilterInput>;
  and?: InputMaybe<Array<InputMaybe<ComponentEventsFaqItemFiltersInput>>>;
  not?: InputMaybe<ComponentEventsFaqItemFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentEventsFaqItemFiltersInput>>>;
  q?: InputMaybe<StringFilterInput>;
};

export type ComponentEventsFaqItemInput = {
  a?: InputMaybe<Scalars['String']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  q?: InputMaybe<Scalars['String']['input']>;
};

export type ComponentEventsSession = {
  __typename?: 'ComponentEventsSession';
  capacity?: Maybe<Scalars['Int']['output']>;
  durationMin?: Maybe<Scalars['Int']['output']>;
  externalUrl?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  key: Scalars['String']['output'];
  pgisha?: Maybe<PgishaEntityResponse>;
  recordingUrl?: Maybe<Scalars['String']['output']>;
  room?: Maybe<Enum_Componenteventssession_Room>;
  startsAt: Scalars['DateTime']['output'];
  state?: Maybe<Enum_Componenteventssession_State>;
  timezone?: Maybe<Scalars['String']['output']>;
};

export type ComponentEventsSessionFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentEventsSessionFiltersInput>>>;
  capacity?: InputMaybe<IntFilterInput>;
  durationMin?: InputMaybe<IntFilterInput>;
  externalUrl?: InputMaybe<StringFilterInput>;
  key?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<ComponentEventsSessionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentEventsSessionFiltersInput>>>;
  pgisha?: InputMaybe<PgishaFiltersInput>;
  recordingUrl?: InputMaybe<StringFilterInput>;
  room?: InputMaybe<StringFilterInput>;
  startsAt?: InputMaybe<DateTimeFilterInput>;
  state?: InputMaybe<StringFilterInput>;
  timezone?: InputMaybe<StringFilterInput>;
};

export type ComponentEventsSessionInput = {
  capacity?: InputMaybe<Scalars['Int']['input']>;
  durationMin?: InputMaybe<Scalars['Int']['input']>;
  externalUrl?: InputMaybe<Scalars['String']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  key?: InputMaybe<Scalars['String']['input']>;
  pgisha?: InputMaybe<Scalars['ID']['input']>;
  recordingUrl?: InputMaybe<Scalars['String']['input']>;
  room?: InputMaybe<Enum_Componenteventssession_Room>;
  startsAt?: InputMaybe<Scalars['DateTime']['input']>;
  state?: InputMaybe<Enum_Componenteventssession_State>;
  timezone?: InputMaybe<Scalars['String']['input']>;
};

export type ComponentNewCoveredMissions = {
  __typename?: 'ComponentNewCoveredMissions';
  extracted_mission_idx?: Maybe<Scalars['String']['output']>;
  hours?: Maybe<Scalars['Float']['output']>;
  id: Scalars['ID']['output'];
  price?: Maybe<Scalars['Float']['output']>;
};

export type ComponentNewCoveredMissionsFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentNewCoveredMissionsFiltersInput>>>;
  extracted_mission_idx?: InputMaybe<StringFilterInput>;
  hours?: InputMaybe<FloatFilterInput>;
  not?: InputMaybe<ComponentNewCoveredMissionsFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentNewCoveredMissionsFiltersInput>>>;
  price?: InputMaybe<FloatFilterInput>;
};

export type ComponentNewCoveredMissionsInput = {
  extracted_mission_idx?: InputMaybe<Scalars['String']['input']>;
  hours?: InputMaybe<Scalars['Float']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  price?: InputMaybe<Scalars['Float']['input']>;
};

export type ComponentNewCoveredResources = {
  __typename?: 'ComponentNewCoveredResources';
  extracted_resource_idx?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  price?: Maybe<Scalars['Float']['output']>;
  quantity?: Maybe<Scalars['Float']['output']>;
};

export type ComponentNewCoveredResourcesFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentNewCoveredResourcesFiltersInput>>>;
  extracted_resource_idx?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<ComponentNewCoveredResourcesFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentNewCoveredResourcesFiltersInput>>>;
  price?: InputMaybe<FloatFilterInput>;
  quantity?: InputMaybe<FloatFilterInput>;
};

export type ComponentNewCoveredResourcesInput = {
  extracted_resource_idx?: InputMaybe<Scalars['String']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  price?: InputMaybe<Scalars['Float']['input']>;
  quantity?: InputMaybe<Scalars['Float']['input']>;
};

export type ComponentNewEdits = {
  __typename?: 'ComponentNewEdits';
  id: Scalars['ID']['output'];
  versionText?: Maybe<Scalars['String']['output']>;
};

export type ComponentNewEditsFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentNewEditsFiltersInput>>>;
  not?: InputMaybe<ComponentNewEditsFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentNewEditsFiltersInput>>>;
  versionText?: InputMaybe<StringFilterInput>;
};

export type ComponentNewEditsInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  versionText?: InputMaybe<Scalars['String']['input']>;
};

export type ComponentNewExtractedMissions = {
  __typename?: 'ComponentNewExtractedMissions';
  hoursEst?: Maybe<Scalars['Float']['output']>;
  id: Scalars['ID']['output'];
  importance?: Maybe<Enum_Componentnewextractedmissions_Importance>;
  missions?: Maybe<MissionRelationResponseCollection>;
  name?: Maybe<Scalars['String']['output']>;
  notes?: Maybe<Scalars['String']['output']>;
};


export type ComponentNewExtractedMissionsMissionsArgs = {
  filters?: InputMaybe<MissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type ComponentNewExtractedMissionsFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentNewExtractedMissionsFiltersInput>>>;
  hoursEst?: InputMaybe<FloatFilterInput>;
  importance?: InputMaybe<StringFilterInput>;
  missions?: InputMaybe<MissionFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<ComponentNewExtractedMissionsFiltersInput>;
  notes?: InputMaybe<StringFilterInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentNewExtractedMissionsFiltersInput>>>;
};

export type ComponentNewExtractedMissionsInput = {
  hoursEst?: InputMaybe<Scalars['Float']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  importance?: InputMaybe<Enum_Componentnewextractedmissions_Importance>;
  missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  name?: InputMaybe<Scalars['String']['input']>;
  notes?: InputMaybe<Scalars['String']['input']>;
};

export type ComponentNewExtractedResources = {
  __typename?: 'ComponentNewExtractedResources';
  id: Scalars['ID']['output'];
  importance?: Maybe<Enum_Componentnewextractedresources_Importance>;
  kindOf?: Maybe<Enum_Componentnewextractedresources_Kindof>;
  mashaabims?: Maybe<MashaabimRelationResponseCollection>;
  name?: Maybe<Scalars['String']['output']>;
  notes?: Maybe<Scalars['String']['output']>;
  quantityEst?: Maybe<Scalars['Float']['output']>;
};


export type ComponentNewExtractedResourcesMashaabimsArgs = {
  filters?: InputMaybe<MashaabimFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type ComponentNewExtractedResourcesFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentNewExtractedResourcesFiltersInput>>>;
  importance?: InputMaybe<StringFilterInput>;
  kindOf?: InputMaybe<StringFilterInput>;
  mashaabims?: InputMaybe<MashaabimFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<ComponentNewExtractedResourcesFiltersInput>;
  notes?: InputMaybe<StringFilterInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentNewExtractedResourcesFiltersInput>>>;
  quantityEst?: InputMaybe<FloatFilterInput>;
};

export type ComponentNewExtractedResourcesInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  importance?: InputMaybe<Enum_Componentnewextractedresources_Importance>;
  kindOf?: InputMaybe<Enum_Componentnewextractedresources_Kindof>;
  mashaabims?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  name?: InputMaybe<Scalars['String']['input']>;
  notes?: InputMaybe<Scalars['String']['input']>;
  quantityEst?: InputMaybe<Scalars['Float']['input']>;
};

export type ComponentNewLocation = {
  __typename?: 'ComponentNewLocation';
  id: Scalars['ID']['output'];
  lat?: Maybe<Scalars['Float']['output']>;
  lng?: Maybe<Scalars['Float']['output']>;
  location_hint?: Maybe<Scalars['String']['output']>;
  location_mode?: Maybe<Enum_Componentnewlocation_Location_Mode>;
  radius?: Maybe<Scalars['Long']['output']>;
};

export type ComponentNewLocationFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentNewLocationFiltersInput>>>;
  lat?: InputMaybe<FloatFilterInput>;
  lng?: InputMaybe<FloatFilterInput>;
  location_hint?: InputMaybe<StringFilterInput>;
  location_mode?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<ComponentNewLocationFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentNewLocationFiltersInput>>>;
  radius?: InputMaybe<LongFilterInput>;
};

export type ComponentNewLocationInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  lat?: InputMaybe<Scalars['Float']['input']>;
  lng?: InputMaybe<Scalars['Float']['input']>;
  location_hint?: InputMaybe<Scalars['String']['input']>;
  location_mode?: InputMaybe<Enum_Componentnewlocation_Location_Mode>;
  radius?: InputMaybe<Scalars['Long']['input']>;
};

export type ComponentNewMeeting = {
  __typename?: 'ComponentNewMeeting';
  available?: Maybe<Scalars['Boolean']['output']>;
  id: Scalars['ID']['output'];
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
};

export type ComponentNewMeetingFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentNewMeetingFiltersInput>>>;
  available?: InputMaybe<BooleanFilterInput>;
  not?: InputMaybe<ComponentNewMeetingFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentNewMeetingFiltersInput>>>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type ComponentNewMeetingInput = {
  available?: InputMaybe<Scalars['Boolean']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
};

export type ComponentNewMonter = {
  __typename?: 'ComponentNewMonter';
  finnished_mission?: Maybe<FinnishedMissionEntityResponse>;
  hours?: Maybe<Scalars['Float']['output']>;
  hoursDone?: Maybe<Scalars['Float']['output']>;
  id: Scalars['ID']['output'];
  isDone?: Maybe<Scalars['Boolean']['output']>;
  monthStart?: Maybe<Scalars['Date']['output']>;
};

export type ComponentNewMonterFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentNewMonterFiltersInput>>>;
  finnished_mission?: InputMaybe<FinnishedMissionFiltersInput>;
  hours?: InputMaybe<FloatFilterInput>;
  hoursDone?: InputMaybe<FloatFilterInput>;
  isDone?: InputMaybe<BooleanFilterInput>;
  monthStart?: InputMaybe<DateFilterInput>;
  not?: InputMaybe<ComponentNewMonterFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentNewMonterFiltersInput>>>;
};

export type ComponentNewMonterInput = {
  finnished_mission?: InputMaybe<Scalars['ID']['input']>;
  hours?: InputMaybe<Scalars['Float']['input']>;
  hoursDone?: InputMaybe<Scalars['Float']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isDone?: InputMaybe<Scalars['Boolean']['input']>;
  monthStart?: InputMaybe<Scalars['Date']['input']>;
};

export type ComponentNewNego = {
  __typename?: 'ComponentNewNego';
  dates?: Maybe<Scalars['DateTime']['output']>;
  descrip?: Maybe<Scalars['String']['output']>;
  hearotMeyuchadot?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  ide?: Maybe<Scalars['Int']['output']>;
  isOriginal?: Maybe<Scalars['Boolean']['output']>;
  name?: Maybe<Scalars['String']['output']>;
  noofhours?: Maybe<Scalars['Float']['output']>;
  perhour?: Maybe<Scalars['Float']['output']>;
  skills?: Maybe<SkillRelationResponseCollection>;
  sqadualed?: Maybe<Scalars['DateTime']['output']>;
  tafkidim?: Maybe<TafkidimEntityResponse>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
  work_way?: Maybe<WorkWayEntityResponse>;
};


export type ComponentNewNegoSkillsArgs = {
  filters?: InputMaybe<SkillFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type ComponentNewNegoFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentNewNegoFiltersInput>>>;
  dates?: InputMaybe<DateTimeFilterInput>;
  descrip?: InputMaybe<StringFilterInput>;
  hearotMeyuchadot?: InputMaybe<StringFilterInput>;
  ide?: InputMaybe<IntFilterInput>;
  isOriginal?: InputMaybe<BooleanFilterInput>;
  name?: InputMaybe<StringFilterInput>;
  noofhours?: InputMaybe<FloatFilterInput>;
  not?: InputMaybe<ComponentNewNegoFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentNewNegoFiltersInput>>>;
  perhour?: InputMaybe<FloatFilterInput>;
  skills?: InputMaybe<SkillFiltersInput>;
  sqadualed?: InputMaybe<DateTimeFilterInput>;
  tafkidim?: InputMaybe<TafkidimFiltersInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
  work_way?: InputMaybe<WorkWayFiltersInput>;
};

export type ComponentNewNegoInput = {
  dates?: InputMaybe<Scalars['DateTime']['input']>;
  descrip?: InputMaybe<Scalars['String']['input']>;
  hearotMeyuchadot?: InputMaybe<Scalars['String']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  ide?: InputMaybe<Scalars['Int']['input']>;
  isOriginal?: InputMaybe<Scalars['Boolean']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  noofhours?: InputMaybe<Scalars['Float']['input']>;
  perhour?: InputMaybe<Scalars['Float']['input']>;
  skills?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sqadualed?: InputMaybe<Scalars['DateTime']['input']>;
  tafkidim?: InputMaybe<Scalars['ID']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
  work_way?: InputMaybe<Scalars['ID']['input']>;
};

export type ComponentNewNegom = {
  __typename?: 'ComponentNewNegom';
  descrip?: Maybe<Scalars['String']['output']>;
  easy?: Maybe<Scalars['Float']['output']>;
  hm?: Maybe<Scalars['Float']['output']>;
  id: Scalars['ID']['output'];
  kindOf?: Maybe<Enum_Componentnewnegom_Kindof>;
  linkto?: Maybe<Scalars['String']['output']>;
  name?: Maybe<Scalars['String']['output']>;
  price?: Maybe<Scalars['Float']['output']>;
  spnot?: Maybe<Scalars['String']['output']>;
  sqadualed?: Maybe<Scalars['DateTime']['output']>;
  sqadualedf?: Maybe<Scalars['DateTime']['output']>;
  vots?: Maybe<Array<Maybe<ComponentProjectsVots>>>;
};


export type ComponentNewNegomVotsArgs = {
  filters?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type ComponentNewNegomFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentNewNegomFiltersInput>>>;
  descrip?: InputMaybe<StringFilterInput>;
  easy?: InputMaybe<FloatFilterInput>;
  hm?: InputMaybe<FloatFilterInput>;
  kindOf?: InputMaybe<StringFilterInput>;
  linkto?: InputMaybe<StringFilterInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<ComponentNewNegomFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentNewNegomFiltersInput>>>;
  price?: InputMaybe<FloatFilterInput>;
  spnot?: InputMaybe<StringFilterInput>;
  sqadualed?: InputMaybe<DateTimeFilterInput>;
  sqadualedf?: InputMaybe<DateTimeFilterInput>;
  vots?: InputMaybe<ComponentProjectsVotsFiltersInput>;
};

export type ComponentNewNegomInput = {
  descrip?: InputMaybe<Scalars['String']['input']>;
  easy?: InputMaybe<Scalars['Float']['input']>;
  hm?: InputMaybe<Scalars['Float']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  kindOf?: InputMaybe<Enum_Componentnewnegom_Kindof>;
  linkto?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  price?: InputMaybe<Scalars['Float']['input']>;
  spnot?: InputMaybe<Scalars['String']['input']>;
  sqadualed?: InputMaybe<Scalars['DateTime']['input']>;
  sqadualedf?: InputMaybe<Scalars['DateTime']['input']>;
  vots?: InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>;
};

export type ComponentNewSeen = {
  __typename?: 'ComponentNewSeen';
  id: Scalars['ID']['output'];
  seenBy?: Maybe<Scalars['Boolean']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
};

export type ComponentNewSeenFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentNewSeenFiltersInput>>>;
  not?: InputMaybe<ComponentNewSeenFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentNewSeenFiltersInput>>>;
  seenBy?: InputMaybe<BooleanFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type ComponentNewSeenInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  seenBy?: InputMaybe<Scalars['Boolean']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
};

export type ComponentNewTimes = {
  __typename?: 'ComponentNewTimes';
  id: Scalars['ID']['output'];
  start?: Maybe<Scalars['DateTime']['output']>;
  stop?: Maybe<Scalars['DateTime']['output']>;
};

export type ComponentNewTimesFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentNewTimesFiltersInput>>>;
  not?: InputMaybe<ComponentNewTimesFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentNewTimesFiltersInput>>>;
  start?: InputMaybe<DateTimeFilterInput>;
  stop?: InputMaybe<DateTimeFilterInput>;
};

export type ComponentNewTimesInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  start?: InputMaybe<Scalars['DateTime']['input']>;
  stop?: InputMaybe<Scalars['DateTime']['input']>;
};

export type ComponentNewUserAndIshur = {
  __typename?: 'ComponentNewUserAndIshur';
  appruved?: Maybe<Scalars['Boolean']['output']>;
  id: Scalars['ID']['output'];
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
};

export type ComponentNewUserAndIshurFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentNewUserAndIshurFiltersInput>>>;
  appruved?: InputMaybe<BooleanFilterInput>;
  not?: InputMaybe<ComponentNewUserAndIshurFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentNewUserAndIshurFiltersInput>>>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type ComponentNewUserAndIshurInput = {
  appruved?: InputMaybe<Scalars['Boolean']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
};

export type ComponentNewWillingnessEntries = {
  __typename?: 'ComponentNewWillingnessEntries';
  agree?: Maybe<Scalars['Boolean']['output']>;
  id: Scalars['ID']['output'];
  item_idx?: Maybe<Scalars['Int']['output']>;
  item_kind?: Maybe<Enum_Componentnewwillingnessentries_Item_Kind>;
  note?: Maybe<Scalars['String']['output']>;
  submittedAt?: Maybe<Scalars['DateTime']['output']>;
  termsDigest?: Maybe<Scalars['String']['output']>;
  user?: Maybe<UsersPermissionsUserEntityResponse>;
  willingAmount?: Maybe<Scalars['Float']['output']>;
  willingHours?: Maybe<Scalars['Float']['output']>;
};

export type ComponentNewWillingnessEntriesFiltersInput = {
  agree?: InputMaybe<BooleanFilterInput>;
  and?: InputMaybe<Array<InputMaybe<ComponentNewWillingnessEntriesFiltersInput>>>;
  item_idx?: InputMaybe<IntFilterInput>;
  item_kind?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<ComponentNewWillingnessEntriesFiltersInput>;
  note?: InputMaybe<StringFilterInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentNewWillingnessEntriesFiltersInput>>>;
  submittedAt?: InputMaybe<DateTimeFilterInput>;
  termsDigest?: InputMaybe<StringFilterInput>;
  user?: InputMaybe<UsersPermissionsUserFiltersInput>;
  willingAmount?: InputMaybe<FloatFilterInput>;
  willingHours?: InputMaybe<FloatFilterInput>;
};

export type ComponentNewWillingnessEntriesInput = {
  agree?: InputMaybe<Scalars['Boolean']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  item_idx?: InputMaybe<Scalars['Int']['input']>;
  item_kind?: InputMaybe<Enum_Componentnewwillingnessentries_Item_Kind>;
  note?: InputMaybe<Scalars['String']['input']>;
  submittedAt?: InputMaybe<Scalars['DateTime']['input']>;
  termsDigest?: InputMaybe<Scalars['String']['input']>;
  user?: InputMaybe<Scalars['ID']['input']>;
  willingAmount?: InputMaybe<Scalars['Float']['input']>;
  willingHours?: InputMaybe<Scalars['Float']['input']>;
};

export type ComponentProjectsAtCostEntry = {
  __typename?: 'ComponentProjectsAtCostEntry';
  amount?: Maybe<Scalars['Float']['output']>;
  id: Scalars['ID']['output'];
  receipt?: Maybe<UploadFileEntityResponse>;
  recipeResource?: Maybe<MatanotRecipeResourceEntityResponse>;
  reportedBy?: Maybe<UsersPermissionsUserEntityResponse>;
  round?: Maybe<Scalars['Int']['output']>;
  status?: Maybe<Enum_Componentprojectsatcostentry_Status>;
};

export type ComponentProjectsAtCostEntryFiltersInput = {
  amount?: InputMaybe<FloatFilterInput>;
  and?: InputMaybe<Array<InputMaybe<ComponentProjectsAtCostEntryFiltersInput>>>;
  not?: InputMaybe<ComponentProjectsAtCostEntryFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentProjectsAtCostEntryFiltersInput>>>;
  recipeResource?: InputMaybe<MatanotRecipeResourceFiltersInput>;
  reportedBy?: InputMaybe<UsersPermissionsUserFiltersInput>;
  round?: InputMaybe<IntFilterInput>;
  status?: InputMaybe<StringFilterInput>;
};

export type ComponentProjectsAtCostEntryInput = {
  amount?: InputMaybe<Scalars['Float']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  receipt?: InputMaybe<Scalars['ID']['input']>;
  recipeResource?: InputMaybe<Scalars['ID']['input']>;
  reportedBy?: InputMaybe<Scalars['ID']['input']>;
  round?: InputMaybe<Scalars['Int']['input']>;
  status?: InputMaybe<Enum_Componentprojectsatcostentry_Status>;
};

export type ComponentProjectsChatre = {
  __typename?: 'ComponentProjectsChatre';
  freetext?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  seen?: Maybe<Scalars['Boolean']['output']>;
  send?: Maybe<UsersPermissionsUserEntityResponse>;
  when?: Maybe<Scalars['DateTime']['output']>;
};

export type ComponentProjectsChatreFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentProjectsChatreFiltersInput>>>;
  freetext?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<ComponentProjectsChatreFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentProjectsChatreFiltersInput>>>;
  seen?: InputMaybe<BooleanFilterInput>;
  send?: InputMaybe<UsersPermissionsUserFiltersInput>;
  when?: InputMaybe<DateTimeFilterInput>;
};

export type ComponentProjectsChatreInput = {
  freetext?: InputMaybe<Scalars['String']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  seen?: InputMaybe<Scalars['Boolean']['input']>;
  send?: InputMaybe<Scalars['ID']['input']>;
  when?: InputMaybe<Scalars['DateTime']['input']>;
};

export type ComponentProjectsConsumedMashabetahalichDeliveries = {
  __typename?: 'ComponentProjectsConsumedMashabetahalichDeliveries';
  id: Scalars['ID']['output'];
  maap?: Maybe<MaapEntityResponse>;
  mashabetahalich?: Maybe<MashabetahalichEntityResponse>;
  quantity?: Maybe<Scalars['Float']['output']>;
};

export type ComponentProjectsConsumedMashabetahalichDeliveriesFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentProjectsConsumedMashabetahalichDeliveriesFiltersInput>>>;
  maap?: InputMaybe<MaapFiltersInput>;
  mashabetahalich?: InputMaybe<MashabetahalichFiltersInput>;
  not?: InputMaybe<ComponentProjectsConsumedMashabetahalichDeliveriesFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentProjectsConsumedMashabetahalichDeliveriesFiltersInput>>>;
  quantity?: InputMaybe<FloatFilterInput>;
};

export type ComponentProjectsConsumedMashabetahalichDeliveriesInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  maap?: InputMaybe<Scalars['ID']['input']>;
  mashabetahalich?: InputMaybe<Scalars['ID']['input']>;
  quantity?: InputMaybe<Scalars['Float']['input']>;
};

export type ComponentProjectsConsumedMissionHours = {
  __typename?: 'ComponentProjectsConsumedMissionHours';
  hours?: Maybe<Scalars['Float']['output']>;
  id: Scalars['ID']['output'];
  mesimabetahalich?: Maybe<MesimabetahalichEntityResponse>;
};

export type ComponentProjectsConsumedMissionHoursFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentProjectsConsumedMissionHoursFiltersInput>>>;
  hours?: InputMaybe<FloatFilterInput>;
  mesimabetahalich?: InputMaybe<MesimabetahalichFiltersInput>;
  not?: InputMaybe<ComponentProjectsConsumedMissionHoursFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentProjectsConsumedMissionHoursFiltersInput>>>;
};

export type ComponentProjectsConsumedMissionHoursInput = {
  hours?: InputMaybe<Scalars['Float']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  mesimabetahalich?: InputMaybe<Scalars['ID']['input']>;
};

export type ComponentProjectsConsumedOpenMu = {
  __typename?: 'ComponentProjectsConsumedOpenMu';
  id: Scalars['ID']['output'];
  open_mashaabim?: Maybe<OpenMashaabimEntityResponse>;
  units?: Maybe<Scalars['Float']['output']>;
};

export type ComponentProjectsConsumedOpenMuFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentProjectsConsumedOpenMuFiltersInput>>>;
  not?: InputMaybe<ComponentProjectsConsumedOpenMuFiltersInput>;
  open_mashaabim?: InputMaybe<OpenMashaabimFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentProjectsConsumedOpenMuFiltersInput>>>;
  units?: InputMaybe<FloatFilterInput>;
};

export type ComponentProjectsConsumedOpenMuInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  open_mashaabim?: InputMaybe<Scalars['ID']['input']>;
  units?: InputMaybe<Scalars['Float']['input']>;
};

export type ComponentProjectsDeliveries = {
  __typename?: 'ComponentProjectsDeliveries';
  confirmedBy?: Maybe<UsersPermissionsUserEntityResponse>;
  cycleIndex?: Maybe<Scalars['Int']['output']>;
  deliveredAt?: Maybe<Scalars['DateTime']['output']>;
  id: Scalars['ID']['output'];
  maap?: Maybe<MaapEntityResponse>;
  note?: Maybe<Scalars['String']['output']>;
  quantity?: Maybe<Scalars['Float']['output']>;
  sheirut_fulfillment?: Maybe<SheirutFulfillmentEntityResponse>;
};

export type ComponentProjectsDeliveriesFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentProjectsDeliveriesFiltersInput>>>;
  confirmedBy?: InputMaybe<UsersPermissionsUserFiltersInput>;
  cycleIndex?: InputMaybe<IntFilterInput>;
  deliveredAt?: InputMaybe<DateTimeFilterInput>;
  maap?: InputMaybe<MaapFiltersInput>;
  not?: InputMaybe<ComponentProjectsDeliveriesFiltersInput>;
  note?: InputMaybe<StringFilterInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentProjectsDeliveriesFiltersInput>>>;
  quantity?: InputMaybe<FloatFilterInput>;
  sheirut_fulfillment?: InputMaybe<SheirutFulfillmentFiltersInput>;
};

export type ComponentProjectsDeliveriesInput = {
  confirmedBy?: InputMaybe<Scalars['ID']['input']>;
  cycleIndex?: InputMaybe<Scalars['Int']['input']>;
  deliveredAt?: InputMaybe<Scalars['DateTime']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  maap?: InputMaybe<Scalars['ID']['input']>;
  note?: InputMaybe<Scalars['String']['input']>;
  quantity?: InputMaybe<Scalars['Float']['input']>;
  sheirut_fulfillment?: InputMaybe<Scalars['ID']['input']>;
};

export type ComponentProjectsHandoff = {
  __typename?: 'ComponentProjectsHandoff';
  at?: Maybe<Scalars['DateTime']['output']>;
  by?: Maybe<UsersPermissionsUserEntityResponse>;
  changes?: Maybe<Scalars['JSON']['output']>;
  id: Scalars['ID']['output'];
  links?: Maybe<Scalars['JSON']['output']>;
  messageId?: Maybe<Scalars['String']['output']>;
  phase?: Maybe<Enum_Componentprojectshandoff_Phase>;
  remaining?: Maybe<Scalars['JSON']['output']>;
  summary?: Maybe<Scalars['String']['output']>;
  verifySteps?: Maybe<Scalars['JSON']['output']>;
  via?: Maybe<Enum_Componentprojectshandoff_Via>;
};

export type ComponentProjectsHandoffFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentProjectsHandoffFiltersInput>>>;
  at?: InputMaybe<DateTimeFilterInput>;
  by?: InputMaybe<UsersPermissionsUserFiltersInput>;
  changes?: InputMaybe<JsonFilterInput>;
  links?: InputMaybe<JsonFilterInput>;
  messageId?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<ComponentProjectsHandoffFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentProjectsHandoffFiltersInput>>>;
  phase?: InputMaybe<StringFilterInput>;
  remaining?: InputMaybe<JsonFilterInput>;
  summary?: InputMaybe<StringFilterInput>;
  verifySteps?: InputMaybe<JsonFilterInput>;
  via?: InputMaybe<StringFilterInput>;
};

export type ComponentProjectsHandoffInput = {
  at?: InputMaybe<Scalars['DateTime']['input']>;
  by?: InputMaybe<Scalars['ID']['input']>;
  changes?: InputMaybe<Scalars['JSON']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  links?: InputMaybe<Scalars['JSON']['input']>;
  messageId?: InputMaybe<Scalars['String']['input']>;
  phase?: InputMaybe<Enum_Componentprojectshandoff_Phase>;
  remaining?: InputMaybe<Scalars['JSON']['input']>;
  summary?: InputMaybe<Scalars['String']['input']>;
  verifySteps?: InputMaybe<Scalars['JSON']['input']>;
  via?: InputMaybe<Enum_Componentprojectshandoff_Via>;
};

export type ComponentProjectsHervachti = {
  __typename?: 'ComponentProjectsHervachti';
  amount?: Maybe<Scalars['Float']['output']>;
  id: Scalars['ID']['output'];
  matbea?: Maybe<MatbeaEntityResponse>;
  mekabel?: Maybe<Scalars['Boolean']['output']>;
  nirsham?: Maybe<Scalars['Boolean']['output']>;
  noten?: Maybe<Scalars['Boolean']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
};

export type ComponentProjectsHervachtiFiltersInput = {
  amount?: InputMaybe<FloatFilterInput>;
  and?: InputMaybe<Array<InputMaybe<ComponentProjectsHervachtiFiltersInput>>>;
  matbea?: InputMaybe<MatbeaFiltersInput>;
  mekabel?: InputMaybe<BooleanFilterInput>;
  nirsham?: InputMaybe<BooleanFilterInput>;
  not?: InputMaybe<ComponentProjectsHervachtiFiltersInput>;
  noten?: InputMaybe<BooleanFilterInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentProjectsHervachtiFiltersInput>>>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type ComponentProjectsHervachtiInput = {
  amount?: InputMaybe<Scalars['Float']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  matbea?: InputMaybe<Scalars['ID']['input']>;
  mekabel?: InputMaybe<Scalars['Boolean']['input']>;
  nirsham?: InputMaybe<Scalars['Boolean']['input']>;
  noten?: InputMaybe<Scalars['Boolean']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
};

export type ComponentProjectsIGotMoney = {
  __typename?: 'ComponentProjectsIGotMoney';
  iGotMoney?: Maybe<Scalars['Boolean']['output']>;
  id: Scalars['ID']['output'];
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
};

export type ComponentProjectsIGotMoneyFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentProjectsIGotMoneyFiltersInput>>>;
  iGotMoney?: InputMaybe<BooleanFilterInput>;
  not?: InputMaybe<ComponentProjectsIGotMoneyFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentProjectsIGotMoneyFiltersInput>>>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type ComponentProjectsIGotMoneyInput = {
  iGotMoney?: InputMaybe<Scalars['Boolean']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
};

export type ComponentProjectsMeeting = {
  __typename?: 'ComponentProjectsMeeting';
  available?: Maybe<Scalars['Boolean']['output']>;
  id: Scalars['ID']['output'];
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
};

export type ComponentProjectsMonter = {
  __typename?: 'ComponentProjectsMonter';
  finnished_mission?: Maybe<FinnishedMissionEntityResponse>;
  hours?: Maybe<Scalars['Float']['output']>;
  hoursdon?: Maybe<Scalars['Float']['output']>;
  id: Scalars['ID']['output'];
  isDone?: Maybe<Scalars['Boolean']['output']>;
  monthStart?: Maybe<Scalars['Date']['output']>;
};

export type ComponentProjectsNegodes = {
  __typename?: 'ComponentProjectsNegodes';
  des?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  name?: Maybe<Scalars['String']['output']>;
  newHours?: Maybe<Scalars['Int']['output']>;
  pic?: Maybe<UploadFileEntityResponse>;
  rechdes?: Maybe<Scalars['String']['output']>;
  vots?: Maybe<Array<Maybe<ComponentProjectsVots>>>;
};


export type ComponentProjectsNegodesVotsArgs = {
  filters?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type ComponentProjectsNegodesFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentProjectsNegodesFiltersInput>>>;
  des?: InputMaybe<StringFilterInput>;
  name?: InputMaybe<StringFilterInput>;
  newHours?: InputMaybe<IntFilterInput>;
  not?: InputMaybe<ComponentProjectsNegodesFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentProjectsNegodesFiltersInput>>>;
  rechdes?: InputMaybe<StringFilterInput>;
  vots?: InputMaybe<ComponentProjectsVotsFiltersInput>;
};

export type ComponentProjectsNegodesInput = {
  des?: InputMaybe<Scalars['String']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  newHours?: InputMaybe<Scalars['Int']['input']>;
  pic?: InputMaybe<Scalars['ID']['input']>;
  rechdes?: InputMaybe<Scalars['String']['input']>;
  vots?: InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>;
};

export type ComponentProjectsNegom = {
  __typename?: 'ComponentProjectsNegom';
  hm?: Maybe<Scalars['Float']['output']>;
  id: Scalars['ID']['output'];
  kindOf?: Maybe<Enum_Componentprojectsnegom_Kindof>;
  notes?: Maybe<Scalars['String']['output']>;
  price?: Maybe<Scalars['Float']['output']>;
  sqadualed?: Maybe<Scalars['DateTime']['output']>;
  sqadualedf?: Maybe<Scalars['DateTime']['output']>;
  total?: Maybe<Scalars['Float']['output']>;
};

export type ComponentProjectsNegomFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentProjectsNegomFiltersInput>>>;
  hm?: InputMaybe<FloatFilterInput>;
  kindOf?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<ComponentProjectsNegomFiltersInput>;
  notes?: InputMaybe<StringFilterInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentProjectsNegomFiltersInput>>>;
  price?: InputMaybe<FloatFilterInput>;
  sqadualed?: InputMaybe<DateTimeFilterInput>;
  sqadualedf?: InputMaybe<DateTimeFilterInput>;
  total?: InputMaybe<FloatFilterInput>;
};

export type ComponentProjectsNegomInput = {
  hm?: InputMaybe<Scalars['Float']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  kindOf?: InputMaybe<Enum_Componentprojectsnegom_Kindof>;
  notes?: InputMaybe<Scalars['String']['input']>;
  price?: InputMaybe<Scalars['Float']['input']>;
  sqadualed?: InputMaybe<Scalars['DateTime']['input']>;
  sqadualedf?: InputMaybe<Scalars['DateTime']['input']>;
  total?: InputMaybe<Scalars['Float']['input']>;
};

export type ComponentProjectsPendmnego = {
  __typename?: 'ComponentProjectsPendmnego';
  id: Scalars['ID']['output'];
  ide?: Maybe<Scalars['Int']['output']>;
  negopendmission?: Maybe<NegopendmissionEntityResponse>;
  order?: Maybe<Scalars['Int']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
  what?: Maybe<Scalars['Boolean']['output']>;
  why?: Maybe<Scalars['String']['output']>;
  zman?: Maybe<Scalars['DateTime']['output']>;
};

export type ComponentProjectsPendmnegoFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentProjectsPendmnegoFiltersInput>>>;
  ide?: InputMaybe<IntFilterInput>;
  negopendmission?: InputMaybe<NegopendmissionFiltersInput>;
  not?: InputMaybe<ComponentProjectsPendmnegoFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentProjectsPendmnegoFiltersInput>>>;
  order?: InputMaybe<IntFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
  what?: InputMaybe<BooleanFilterInput>;
  why?: InputMaybe<StringFilterInput>;
  zman?: InputMaybe<DateTimeFilterInput>;
};

export type ComponentProjectsPendmnegoInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  ide?: InputMaybe<Scalars['Int']['input']>;
  negopendmission?: InputMaybe<Scalars['ID']['input']>;
  order?: InputMaybe<Scalars['Int']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
  what?: InputMaybe<Scalars['Boolean']['input']>;
  why?: InputMaybe<Scalars['String']['input']>;
  zman?: InputMaybe<Scalars['DateTime']['input']>;
};

export type ComponentProjectsShift = {
  __typename?: 'ComponentProjectsShift';
  finnish?: Maybe<Scalars['DateTime']['output']>;
  id: Scalars['ID']['output'];
  noofp?: Maybe<Scalars['Int']['output']>;
  sidur?: Maybe<SidurEntityResponse>;
  start?: Maybe<Scalars['DateTime']['output']>;
  taken?: Maybe<Scalars['Boolean']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
};

export type ComponentProjectsTaskdis = {
  __typename?: 'ComponentProjectsTaskdis';
  id: Scalars['ID']['output'];
  myWhy?: Maybe<Scalars['String']['output']>;
  valiWhy?: Maybe<Scalars['String']['output']>;
};

export type ComponentProjectsTaskdisFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentProjectsTaskdisFiltersInput>>>;
  myWhy?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<ComponentProjectsTaskdisFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentProjectsTaskdisFiltersInput>>>;
  valiWhy?: InputMaybe<StringFilterInput>;
};

export type ComponentProjectsTaskdisInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  myWhy?: InputMaybe<Scalars['String']['input']>;
  valiWhy?: InputMaybe<Scalars['String']['input']>;
};

export type ComponentProjectsUsersOf = {
  __typename?: 'ComponentProjectsUsersOf';
  finnished_mission?: Maybe<FinnishedMissionEntityResponse>;
  id: Scalars['ID']['output'];
  joined?: Maybe<Scalars['Date']['output']>;
  mesimabetahaliche?: Maybe<MesimabetahalichEntityResponse>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
  why?: Maybe<Scalars['String']['output']>;
};

export type ComponentProjectsUsersOfFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentProjectsUsersOfFiltersInput>>>;
  finnished_mission?: InputMaybe<FinnishedMissionFiltersInput>;
  joined?: InputMaybe<DateFilterInput>;
  mesimabetahaliche?: InputMaybe<MesimabetahalichFiltersInput>;
  not?: InputMaybe<ComponentProjectsUsersOfFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentProjectsUsersOfFiltersInput>>>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
  why?: InputMaybe<StringFilterInput>;
};

export type ComponentProjectsUsersOfInput = {
  finnished_mission?: InputMaybe<Scalars['ID']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  joined?: InputMaybe<Scalars['Date']['input']>;
  mesimabetahaliche?: InputMaybe<Scalars['ID']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
  why?: InputMaybe<Scalars['String']['input']>;
};

export type ComponentProjectsVots = {
  __typename?: 'ComponentProjectsVots';
  id: Scalars['ID']['output'];
  ide?: Maybe<Scalars['Int']['output']>;
  order?: Maybe<Scalars['Int']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
  via_project?: Maybe<ProjectEntityResponse>;
  what?: Maybe<Scalars['Boolean']['output']>;
  why?: Maybe<Scalars['String']['output']>;
  zman?: Maybe<Scalars['DateTime']['output']>;
};

export type ComponentProjectsVotsFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentProjectsVotsFiltersInput>>>;
  ide?: InputMaybe<IntFilterInput>;
  not?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentProjectsVotsFiltersInput>>>;
  order?: InputMaybe<IntFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
  via_project?: InputMaybe<ProjectFiltersInput>;
  what?: InputMaybe<BooleanFilterInput>;
  why?: InputMaybe<StringFilterInput>;
  zman?: InputMaybe<DateTimeFilterInput>;
};

export type ComponentProjectsVotsInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  ide?: InputMaybe<Scalars['Int']['input']>;
  order?: InputMaybe<Scalars['Int']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
  via_project?: InputMaybe<Scalars['ID']['input']>;
  what?: InputMaybe<Scalars['Boolean']['input']>;
  why?: InputMaybe<Scalars['String']['input']>;
  zman?: InputMaybe<Scalars['DateTime']['input']>;
};

export type ComponentShopOptionValue = {
  __typename?: 'ComponentShopOptionValue';
  hex?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  image?: Maybe<UploadFileEntityResponse>;
  label?: Maybe<Scalars['String']['output']>;
  position?: Maybe<Scalars['Int']['output']>;
  value: Scalars['String']['output'];
};

export type ComponentShopOptionValueFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ComponentShopOptionValueFiltersInput>>>;
  hex?: InputMaybe<StringFilterInput>;
  label?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<ComponentShopOptionValueFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ComponentShopOptionValueFiltersInput>>>;
  position?: InputMaybe<IntFilterInput>;
  value?: InputMaybe<StringFilterInput>;
};

export type ComponentShopOptionValueInput = {
  hex?: InputMaybe<Scalars['String']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  image?: InputMaybe<Scalars['ID']['input']>;
  label?: InputMaybe<Scalars['String']['input']>;
  position?: InputMaybe<Scalars['Int']['input']>;
  value?: InputMaybe<Scalars['String']['input']>;
};

export type ConsentEvent = {
  __typename?: 'ConsentEvent';
  action: Scalars['String']['output'];
  actor: Scalars['String']['output'];
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  eventId: Scalars['String']['output'];
  payload: Scalars['JSON']['output'];
  stateRoot?: Maybe<Scalars['String']['output']>;
  subjectId?: Maybe<Scalars['String']['output']>;
  subjectType?: Maybe<Scalars['String']['output']>;
  ts?: Maybe<Scalars['Long']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type ConsentEventEntity = {
  __typename?: 'ConsentEventEntity';
  attributes?: Maybe<ConsentEvent>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type ConsentEventEntityResponse = {
  __typename?: 'ConsentEventEntityResponse';
  data?: Maybe<ConsentEventEntity>;
};

export type ConsentEventEntityResponseCollection = {
  __typename?: 'ConsentEventEntityResponseCollection';
  data: Array<ConsentEventEntity>;
  meta: ResponseCollectionMeta;
};

export type ConsentEventFiltersInput = {
  action?: InputMaybe<StringFilterInput>;
  actor?: InputMaybe<StringFilterInput>;
  and?: InputMaybe<Array<InputMaybe<ConsentEventFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  eventId?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  not?: InputMaybe<ConsentEventFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ConsentEventFiltersInput>>>;
  payload?: InputMaybe<JsonFilterInput>;
  stateRoot?: InputMaybe<StringFilterInput>;
  subjectId?: InputMaybe<StringFilterInput>;
  subjectType?: InputMaybe<StringFilterInput>;
  ts?: InputMaybe<LongFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type ConsentEventInput = {
  action?: InputMaybe<Scalars['String']['input']>;
  actor?: InputMaybe<Scalars['String']['input']>;
  eventId?: InputMaybe<Scalars['String']['input']>;
  payload?: InputMaybe<Scalars['JSON']['input']>;
  stateRoot?: InputMaybe<Scalars['String']['input']>;
  subjectId?: InputMaybe<Scalars['String']['input']>;
  subjectType?: InputMaybe<Scalars['String']['input']>;
  ts?: InputMaybe<Scalars['Long']['input']>;
};

export type ContentReport = {
  __typename?: 'ContentReport';
  answerUntil?: Maybe<Scalars['DateTime']['output']>;
  authors?: Maybe<Scalars['JSON']['output']>;
  caseId?: Maybe<Scalars['String']['output']>;
  copy?: Maybe<Scalars['JSON']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  held?: Maybe<Scalars['Boolean']['output']>;
  heldUntil?: Maybe<Scalars['DateTime']['output']>;
  inImage?: Maybe<Scalars['Boolean']['output']>;
  itemId?: Maybe<Scalars['String']['output']>;
  itemType?: Maybe<Scalars['String']['output']>;
  lang?: Maybe<Scalars['String']['output']>;
  log?: Maybe<Scalars['JSON']['output']>;
  outcome?: Maybe<Enum_Contentreport_Outcome>;
  page?: Maybe<Scalars['String']['output']>;
  reason?: Maybe<Enum_Contentreport_Reason>;
  reporterId?: Maybe<Scalars['String']['output']>;
  status?: Maybe<Enum_Contentreport_Status>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  wantsReply?: Maybe<Scalars['Boolean']['output']>;
  words?: Maybe<Scalars['String']['output']>;
};

export type ContentReportEntity = {
  __typename?: 'ContentReportEntity';
  attributes?: Maybe<ContentReport>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type ContentReportEntityResponse = {
  __typename?: 'ContentReportEntityResponse';
  data?: Maybe<ContentReportEntity>;
};

export type ContentReportEntityResponseCollection = {
  __typename?: 'ContentReportEntityResponseCollection';
  data: Array<ContentReportEntity>;
  meta: ResponseCollectionMeta;
};

export type ContentReportFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ContentReportFiltersInput>>>;
  answerUntil?: InputMaybe<DateTimeFilterInput>;
  authors?: InputMaybe<JsonFilterInput>;
  caseId?: InputMaybe<StringFilterInput>;
  copy?: InputMaybe<JsonFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  held?: InputMaybe<BooleanFilterInput>;
  heldUntil?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  inImage?: InputMaybe<BooleanFilterInput>;
  itemId?: InputMaybe<StringFilterInput>;
  itemType?: InputMaybe<StringFilterInput>;
  lang?: InputMaybe<StringFilterInput>;
  log?: InputMaybe<JsonFilterInput>;
  not?: InputMaybe<ContentReportFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ContentReportFiltersInput>>>;
  outcome?: InputMaybe<StringFilterInput>;
  page?: InputMaybe<StringFilterInput>;
  reason?: InputMaybe<StringFilterInput>;
  reporterId?: InputMaybe<StringFilterInput>;
  status?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  wantsReply?: InputMaybe<BooleanFilterInput>;
  words?: InputMaybe<StringFilterInput>;
};

export type ContentReportInput = {
  answerUntil?: InputMaybe<Scalars['DateTime']['input']>;
  authors?: InputMaybe<Scalars['JSON']['input']>;
  caseId?: InputMaybe<Scalars['String']['input']>;
  copy?: InputMaybe<Scalars['JSON']['input']>;
  held?: InputMaybe<Scalars['Boolean']['input']>;
  heldUntil?: InputMaybe<Scalars['DateTime']['input']>;
  inImage?: InputMaybe<Scalars['Boolean']['input']>;
  itemId?: InputMaybe<Scalars['String']['input']>;
  itemType?: InputMaybe<Scalars['String']['input']>;
  lang?: InputMaybe<Scalars['String']['input']>;
  log?: InputMaybe<Scalars['JSON']['input']>;
  outcome?: InputMaybe<Enum_Contentreport_Outcome>;
  page?: InputMaybe<Scalars['String']['input']>;
  reason?: InputMaybe<Enum_Contentreport_Reason>;
  reporterId?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<Enum_Contentreport_Status>;
  wantsReply?: InputMaybe<Scalars['Boolean']['input']>;
  words?: InputMaybe<Scalars['String']['input']>;
};

export type ConventionText = {
  __typename?: 'ConventionText';
  conventionText?: Maybe<Scalars['String']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<ConventionTextRelationResponseCollection>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  type?: Maybe<Scalars['String']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};


export type ConventionTextLocalizationsArgs = {
  filters?: InputMaybe<ConventionTextFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type ConventionTextEntity = {
  __typename?: 'ConventionTextEntity';
  attributes?: Maybe<ConventionText>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type ConventionTextEntityResponse = {
  __typename?: 'ConventionTextEntityResponse';
  data?: Maybe<ConventionTextEntity>;
};

export type ConventionTextEntityResponseCollection = {
  __typename?: 'ConventionTextEntityResponseCollection';
  data: Array<ConventionTextEntity>;
  meta: ResponseCollectionMeta;
};

export type ConventionTextFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ConventionTextFiltersInput>>>;
  conventionText?: InputMaybe<StringFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<ConventionTextFiltersInput>;
  not?: InputMaybe<ConventionTextFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ConventionTextFiltersInput>>>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  type?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type ConventionTextInput = {
  conventionText?: InputMaybe<Scalars['String']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  type?: InputMaybe<Scalars['String']['input']>;
};

export type ConventionTextRelationResponseCollection = {
  __typename?: 'ConventionTextRelationResponseCollection';
  data: Array<ConventionTextEntity>;
};

export type Cuntry = {
  __typename?: 'Cuntry';
  alpha2?: Maybe<Scalars['String']['output']>;
  alpha3?: Maybe<Scalars['String']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  deffinitions?: Maybe<DeffinitionRelationResponseCollection>;
  flug?: Maybe<UploadFileRelationResponseCollection>;
  free_people?: Maybe<ChezinRelationResponseCollection>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<CuntryRelationResponseCollection>;
  name?: Maybe<Scalars['String']['output']>;
  negotiations?: Maybe<NegotiationRelationResponseCollection>;
  projects?: Maybe<ProjectRelationResponseCollection>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  signingNumber?: Maybe<Scalars['Long']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users?: Maybe<UsersPermissionsUserRelationResponseCollection>;
};


export type CuntryDeffinitionsArgs = {
  filters?: InputMaybe<DeffinitionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type CuntryFlugArgs = {
  filters?: InputMaybe<UploadFileFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type CuntryFree_PeopleArgs = {
  filters?: InputMaybe<ChezinFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type CuntryLocalizationsArgs = {
  filters?: InputMaybe<CuntryFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type CuntryNegotiationsArgs = {
  filters?: InputMaybe<NegotiationFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type CuntryProjectsArgs = {
  filters?: InputMaybe<ProjectFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type CuntryUsersArgs = {
  filters?: InputMaybe<UsersPermissionsUserFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type CuntryEntity = {
  __typename?: 'CuntryEntity';
  attributes?: Maybe<Cuntry>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type CuntryEntityResponse = {
  __typename?: 'CuntryEntityResponse';
  data?: Maybe<CuntryEntity>;
};

export type CuntryEntityResponseCollection = {
  __typename?: 'CuntryEntityResponseCollection';
  data: Array<CuntryEntity>;
  meta: ResponseCollectionMeta;
};

export type CuntryFiltersInput = {
  alpha2?: InputMaybe<StringFilterInput>;
  alpha3?: InputMaybe<StringFilterInput>;
  and?: InputMaybe<Array<InputMaybe<CuntryFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  deffinitions?: InputMaybe<DeffinitionFiltersInput>;
  free_people?: InputMaybe<ChezinFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<CuntryFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  negotiations?: InputMaybe<NegotiationFiltersInput>;
  not?: InputMaybe<CuntryFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<CuntryFiltersInput>>>;
  projects?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  signingNumber?: InputMaybe<LongFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type CuntryInput = {
  alpha2?: InputMaybe<Scalars['String']['input']>;
  alpha3?: InputMaybe<Scalars['String']['input']>;
  deffinitions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  flug?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  free_people?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  name?: InputMaybe<Scalars['String']['input']>;
  negotiations?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  projects?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  signingNumber?: InputMaybe<Scalars['Long']['input']>;
  users?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type CuntryRelationResponseCollection = {
  __typename?: 'CuntryRelationResponseCollection';
  data: Array<CuntryEntity>;
};

export type DateFilterInput = {
  and?: InputMaybe<Array<InputMaybe<Scalars['Date']['input']>>>;
  between?: InputMaybe<Array<InputMaybe<Scalars['Date']['input']>>>;
  contains?: InputMaybe<Scalars['Date']['input']>;
  containsi?: InputMaybe<Scalars['Date']['input']>;
  endsWith?: InputMaybe<Scalars['Date']['input']>;
  eq?: InputMaybe<Scalars['Date']['input']>;
  eqi?: InputMaybe<Scalars['Date']['input']>;
  gt?: InputMaybe<Scalars['Date']['input']>;
  gte?: InputMaybe<Scalars['Date']['input']>;
  in?: InputMaybe<Array<InputMaybe<Scalars['Date']['input']>>>;
  lt?: InputMaybe<Scalars['Date']['input']>;
  lte?: InputMaybe<Scalars['Date']['input']>;
  ne?: InputMaybe<Scalars['Date']['input']>;
  nei?: InputMaybe<Scalars['Date']['input']>;
  not?: InputMaybe<DateFilterInput>;
  notContains?: InputMaybe<Scalars['Date']['input']>;
  notContainsi?: InputMaybe<Scalars['Date']['input']>;
  notIn?: InputMaybe<Array<InputMaybe<Scalars['Date']['input']>>>;
  notNull?: InputMaybe<Scalars['Boolean']['input']>;
  null?: InputMaybe<Scalars['Boolean']['input']>;
  or?: InputMaybe<Array<InputMaybe<Scalars['Date']['input']>>>;
  startsWith?: InputMaybe<Scalars['Date']['input']>;
};

export type DateTimeFilterInput = {
  and?: InputMaybe<Array<InputMaybe<Scalars['DateTime']['input']>>>;
  between?: InputMaybe<Array<InputMaybe<Scalars['DateTime']['input']>>>;
  contains?: InputMaybe<Scalars['DateTime']['input']>;
  containsi?: InputMaybe<Scalars['DateTime']['input']>;
  endsWith?: InputMaybe<Scalars['DateTime']['input']>;
  eq?: InputMaybe<Scalars['DateTime']['input']>;
  eqi?: InputMaybe<Scalars['DateTime']['input']>;
  gt?: InputMaybe<Scalars['DateTime']['input']>;
  gte?: InputMaybe<Scalars['DateTime']['input']>;
  in?: InputMaybe<Array<InputMaybe<Scalars['DateTime']['input']>>>;
  lt?: InputMaybe<Scalars['DateTime']['input']>;
  lte?: InputMaybe<Scalars['DateTime']['input']>;
  ne?: InputMaybe<Scalars['DateTime']['input']>;
  nei?: InputMaybe<Scalars['DateTime']['input']>;
  not?: InputMaybe<DateTimeFilterInput>;
  notContains?: InputMaybe<Scalars['DateTime']['input']>;
  notContainsi?: InputMaybe<Scalars['DateTime']['input']>;
  notIn?: InputMaybe<Array<InputMaybe<Scalars['DateTime']['input']>>>;
  notNull?: InputMaybe<Scalars['Boolean']['input']>;
  null?: InputMaybe<Scalars['Boolean']['input']>;
  or?: InputMaybe<Array<InputMaybe<Scalars['DateTime']['input']>>>;
  startsWith?: InputMaybe<Scalars['DateTime']['input']>;
};

export type Dea = {
  __typename?: 'Dea';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  desc?: Maybe<Scalars['JSON']['output']>;
  head?: Maybe<Scalars['String']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  solutions?: Maybe<SolutionRelationResponseCollection>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  votes?: Maybe<VoteRelationResponseCollection>;
};


export type DeaSolutionsArgs = {
  filters?: InputMaybe<SolutionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type DeaVotesArgs = {
  filters?: InputMaybe<VoteFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type DeaEntity = {
  __typename?: 'DeaEntity';
  attributes?: Maybe<Dea>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type DeaEntityResponse = {
  __typename?: 'DeaEntityResponse';
  data?: Maybe<DeaEntity>;
};

export type DeaEntityResponseCollection = {
  __typename?: 'DeaEntityResponseCollection';
  data: Array<DeaEntity>;
  meta: ResponseCollectionMeta;
};

export type DeaFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<DeaFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  desc?: InputMaybe<JsonFilterInput>;
  head?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  not?: InputMaybe<DeaFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<DeaFiltersInput>>>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  solutions?: InputMaybe<SolutionFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  votes?: InputMaybe<VoteFiltersInput>;
};

export type DeaInput = {
  desc?: InputMaybe<Scalars['JSON']['input']>;
  head?: InputMaybe<Scalars['String']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  solutions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  votes?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type DeaRelationResponseCollection = {
  __typename?: 'DeaRelationResponseCollection';
  data: Array<DeaEntity>;
};

export type Deal = {
  __typename?: 'Deal';
  costumers?: Maybe<UsersPermissionsUserRelationResponseCollection>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  salers?: Maybe<ProjectRelationResponseCollection>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};


export type DealCostumersArgs = {
  filters?: InputMaybe<UsersPermissionsUserFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type DealSalersArgs = {
  filters?: InputMaybe<ProjectFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type DealEntity = {
  __typename?: 'DealEntity';
  attributes?: Maybe<Deal>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type DealEntityResponse = {
  __typename?: 'DealEntityResponse';
  data?: Maybe<DealEntity>;
};

export type DealEntityResponseCollection = {
  __typename?: 'DealEntityResponseCollection';
  data: Array<DealEntity>;
  meta: ResponseCollectionMeta;
};

export type DealFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<DealFiltersInput>>>;
  costumers?: InputMaybe<UsersPermissionsUserFiltersInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  not?: InputMaybe<DealFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<DealFiltersInput>>>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  salers?: InputMaybe<ProjectFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type DealInput = {
  costumers?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  salers?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type DealRelationResponseCollection = {
  __typename?: 'DealRelationResponseCollection';
  data: Array<DealEntity>;
};

export type Decision = {
  __typename?: 'Decision';
  archEndsMembership?: Maybe<Scalars['Boolean']['output']>;
  archMashabetahalich?: Maybe<MashabetahalichEntityResponse>;
  archMatanot?: Maybe<MatanotEntityResponse>;
  archMember?: Maybe<UsersPermissionsUserEntityResponse>;
  archMesimabetahalich?: Maybe<MesimabetahalichEntityResponse>;
  archOpenMashaabim?: Maybe<OpenMashaabimEntityResponse>;
  archOpenMission?: Maybe<OpenMissionEntityResponse>;
  archScope?: Maybe<Enum_Decision_Archscope>;
  archSource?: Maybe<Enum_Decision_Archsource>;
  archWhy?: Maybe<Scalars['String']['output']>;
  archived: Scalars['Boolean']['output'];
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  decisionName?: Maybe<Scalars['String']['output']>;
  discord?: Maybe<Scalars['String']['output']>;
  drive?: Maybe<Scalars['String']['output']>;
  forums?: Maybe<ForumRelationResponseCollection>;
  fulfillmentStep?: Maybe<FulfillmentStepEntityResponse>;
  github?: Maybe<Scalars['String']['output']>;
  kind?: Maybe<Enum_Decision_Kind>;
  matanot?: Maybe<MatanotEntityResponse>;
  moreHours?: Maybe<MesimabetahalichEntityResponse>;
  negoarch?: Maybe<Array<Maybe<ComponentDesisionNegoarch>>>;
  negodes?: Maybe<Array<Maybe<ComponentProjectsNegodes>>>;
  negom?: Maybe<Array<Maybe<ComponentProjectsNegom>>>;
  negopromo?: Maybe<Array<Maybe<ComponentDesisionNegopromo>>>;
  negos?: Maybe<NegoRelationResponseCollection>;
  negostip?: Maybe<Array<Maybe<ComponentDesisionNegostipend>>>;
  newCodeLicense?: Maybe<Scalars['String']['output']>;
  newCodeLicenseYears?: Maybe<Scalars['Int']['output']>;
  newDormancyDays?: Maybe<Scalars['Int']['output']>;
  newFlink?: Maybe<Scalars['String']['output']>;
  newHours?: Maybe<Scalars['Int']['output']>;
  newLook?: Maybe<Scalars['JSON']['output']>;
  newNameKind?: Maybe<Scalars['String']['output']>;
  newPlaybook?: Maybe<Scalars['String']['output']>;
  newPromoPolicy?: Maybe<Scalars['JSON']['output']>;
  newSlug?: Maybe<Scalars['String']['output']>;
  newSplitRule?: Maybe<Scalars['JSON']['output']>;
  newWlink?: Maybe<Scalars['String']['output']>;
  newname?: Maybe<Scalars['String']['output']>;
  newpic?: Maybe<UploadFileEntityResponse>;
  newprides?: Maybe<Scalars['String']['output']>;
  newpubdes?: Maybe<Scalars['String']['output']>;
  playbookDoc?: Maybe<SpaceDocEntityResponse>;
  playbookRole?: Maybe<TafkidimEntityResponse>;
  pluginChange?: Maybe<Scalars['JSON']['output']>;
  projects?: Maybe<ProjectRelationResponseCollection>;
  promotion?: Maybe<PromotionEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  question?: Maybe<Scalars['JSON']['output']>;
  questionRef?: Maybe<Scalars['String']['output']>;
  receiptDeal?: Maybe<SheirutEntityResponse>;
  rikma_event?: Maybe<RikmaEventEntityResponse>;
  rikma_stake?: Maybe<RikmaStakeEntityResponse>;
  sale?: Maybe<SaleEntityResponse>;
  stipFunder?: Maybe<UsersPermissionsUserEntityResponse>;
  stipRecipient?: Maybe<UsersPermissionsUserEntityResponse>;
  stipendPledge?: Maybe<StipendPledgeEntityResponse>;
  stipendProgram?: Maybe<StipendProgramEntityResponse>;
  swapDeadline?: Maybe<Scalars['DateTime']['output']>;
  swapFrom?: Maybe<UsersPermissionsUserEntityResponse>;
  swapGive?: Maybe<ShiftAssignmentEntityResponse>;
  swapPlan?: Maybe<ShiftPlanEntityResponse>;
  swapSilence?: Maybe<Scalars['Boolean']['output']>;
  swapStatus?: Maybe<Enum_Decision_Swapstatus>;
  swapTake?: Maybe<ShiftAssignmentEntityResponse>;
  swapTo?: Maybe<UsersPermissionsUserEntityResponse>;
  targetKind?: Maybe<Enum_Decision_Targetkind>;
  timegrama?: Maybe<TimegramaEntityResponse>;
  timtoM?: Maybe<Scalars['String']['output']>;
  twitter?: Maybe<Scalars['String']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  valluesadd?: Maybe<VallueRelationResponseCollection>;
  valluesles?: Maybe<VallueRelationResponseCollection>;
  votes?: Maybe<VoteRelationResponseCollection>;
  vots?: Maybe<Array<Maybe<ComponentProjectsVots>>>;
  whatsapp?: Maybe<Scalars['String']['output']>;
};


export type DecisionForumsArgs = {
  filters?: InputMaybe<ForumFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type DecisionNegoarchArgs = {
  filters?: InputMaybe<ComponentDesisionNegoarchFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type DecisionNegodesArgs = {
  filters?: InputMaybe<ComponentProjectsNegodesFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type DecisionNegomArgs = {
  filters?: InputMaybe<ComponentProjectsNegomFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type DecisionNegopromoArgs = {
  filters?: InputMaybe<ComponentDesisionNegopromoFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type DecisionNegosArgs = {
  filters?: InputMaybe<NegoFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type DecisionNegostipArgs = {
  filters?: InputMaybe<ComponentDesisionNegostipendFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type DecisionProjectsArgs = {
  filters?: InputMaybe<ProjectFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type DecisionValluesaddArgs = {
  filters?: InputMaybe<VallueFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type DecisionVallueslesArgs = {
  filters?: InputMaybe<VallueFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type DecisionVotesArgs = {
  filters?: InputMaybe<VoteFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type DecisionVotsArgs = {
  filters?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type DecisionEntity = {
  __typename?: 'DecisionEntity';
  attributes?: Maybe<Decision>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type DecisionEntityResponse = {
  __typename?: 'DecisionEntityResponse';
  data?: Maybe<DecisionEntity>;
};

export type DecisionEntityResponseCollection = {
  __typename?: 'DecisionEntityResponseCollection';
  data: Array<DecisionEntity>;
  meta: ResponseCollectionMeta;
};

export type DecisionFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<DecisionFiltersInput>>>;
  archEndsMembership?: InputMaybe<BooleanFilterInput>;
  archMashabetahalich?: InputMaybe<MashabetahalichFiltersInput>;
  archMatanot?: InputMaybe<MatanotFiltersInput>;
  archMember?: InputMaybe<UsersPermissionsUserFiltersInput>;
  archMesimabetahalich?: InputMaybe<MesimabetahalichFiltersInput>;
  archOpenMashaabim?: InputMaybe<OpenMashaabimFiltersInput>;
  archOpenMission?: InputMaybe<OpenMissionFiltersInput>;
  archScope?: InputMaybe<StringFilterInput>;
  archSource?: InputMaybe<StringFilterInput>;
  archWhy?: InputMaybe<StringFilterInput>;
  archived?: InputMaybe<BooleanFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  decisionName?: InputMaybe<StringFilterInput>;
  discord?: InputMaybe<StringFilterInput>;
  drive?: InputMaybe<StringFilterInput>;
  forums?: InputMaybe<ForumFiltersInput>;
  fulfillmentStep?: InputMaybe<FulfillmentStepFiltersInput>;
  github?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  kind?: InputMaybe<StringFilterInput>;
  matanot?: InputMaybe<MatanotFiltersInput>;
  moreHours?: InputMaybe<MesimabetahalichFiltersInput>;
  negoarch?: InputMaybe<ComponentDesisionNegoarchFiltersInput>;
  negodes?: InputMaybe<ComponentProjectsNegodesFiltersInput>;
  negom?: InputMaybe<ComponentProjectsNegomFiltersInput>;
  negopromo?: InputMaybe<ComponentDesisionNegopromoFiltersInput>;
  negos?: InputMaybe<NegoFiltersInput>;
  negostip?: InputMaybe<ComponentDesisionNegostipendFiltersInput>;
  newCodeLicense?: InputMaybe<StringFilterInput>;
  newCodeLicenseYears?: InputMaybe<IntFilterInput>;
  newDormancyDays?: InputMaybe<IntFilterInput>;
  newFlink?: InputMaybe<StringFilterInput>;
  newHours?: InputMaybe<IntFilterInput>;
  newLook?: InputMaybe<JsonFilterInput>;
  newNameKind?: InputMaybe<StringFilterInput>;
  newPlaybook?: InputMaybe<StringFilterInput>;
  newPromoPolicy?: InputMaybe<JsonFilterInput>;
  newSlug?: InputMaybe<StringFilterInput>;
  newSplitRule?: InputMaybe<JsonFilterInput>;
  newWlink?: InputMaybe<StringFilterInput>;
  newname?: InputMaybe<StringFilterInput>;
  newprides?: InputMaybe<StringFilterInput>;
  newpubdes?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<DecisionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<DecisionFiltersInput>>>;
  playbookDoc?: InputMaybe<SpaceDocFiltersInput>;
  playbookRole?: InputMaybe<TafkidimFiltersInput>;
  pluginChange?: InputMaybe<JsonFilterInput>;
  projects?: InputMaybe<ProjectFiltersInput>;
  promotion?: InputMaybe<PromotionFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  question?: InputMaybe<JsonFilterInput>;
  questionRef?: InputMaybe<StringFilterInput>;
  receiptDeal?: InputMaybe<SheirutFiltersInput>;
  rikma_event?: InputMaybe<RikmaEventFiltersInput>;
  rikma_stake?: InputMaybe<RikmaStakeFiltersInput>;
  sale?: InputMaybe<SaleFiltersInput>;
  stipFunder?: InputMaybe<UsersPermissionsUserFiltersInput>;
  stipRecipient?: InputMaybe<UsersPermissionsUserFiltersInput>;
  stipendPledge?: InputMaybe<StipendPledgeFiltersInput>;
  stipendProgram?: InputMaybe<StipendProgramFiltersInput>;
  swapDeadline?: InputMaybe<DateTimeFilterInput>;
  swapFrom?: InputMaybe<UsersPermissionsUserFiltersInput>;
  swapGive?: InputMaybe<ShiftAssignmentFiltersInput>;
  swapPlan?: InputMaybe<ShiftPlanFiltersInput>;
  swapSilence?: InputMaybe<BooleanFilterInput>;
  swapStatus?: InputMaybe<StringFilterInput>;
  swapTake?: InputMaybe<ShiftAssignmentFiltersInput>;
  swapTo?: InputMaybe<UsersPermissionsUserFiltersInput>;
  targetKind?: InputMaybe<StringFilterInput>;
  timegrama?: InputMaybe<TimegramaFiltersInput>;
  timtoM?: InputMaybe<StringFilterInput>;
  twitter?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  valluesadd?: InputMaybe<VallueFiltersInput>;
  valluesles?: InputMaybe<VallueFiltersInput>;
  votes?: InputMaybe<VoteFiltersInput>;
  vots?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  whatsapp?: InputMaybe<StringFilterInput>;
};

export type DecisionInput = {
  archEndsMembership?: InputMaybe<Scalars['Boolean']['input']>;
  archMashabetahalich?: InputMaybe<Scalars['ID']['input']>;
  archMatanot?: InputMaybe<Scalars['ID']['input']>;
  archMember?: InputMaybe<Scalars['ID']['input']>;
  archMesimabetahalich?: InputMaybe<Scalars['ID']['input']>;
  archOpenMashaabim?: InputMaybe<Scalars['ID']['input']>;
  archOpenMission?: InputMaybe<Scalars['ID']['input']>;
  archScope?: InputMaybe<Enum_Decision_Archscope>;
  archSource?: InputMaybe<Enum_Decision_Archsource>;
  archWhy?: InputMaybe<Scalars['String']['input']>;
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  decisionName?: InputMaybe<Scalars['String']['input']>;
  discord?: InputMaybe<Scalars['String']['input']>;
  drive?: InputMaybe<Scalars['String']['input']>;
  forums?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  fulfillmentStep?: InputMaybe<Scalars['ID']['input']>;
  github?: InputMaybe<Scalars['String']['input']>;
  kind?: InputMaybe<Enum_Decision_Kind>;
  matanot?: InputMaybe<Scalars['ID']['input']>;
  moreHours?: InputMaybe<Scalars['ID']['input']>;
  negoarch?: InputMaybe<Array<InputMaybe<ComponentDesisionNegoarchInput>>>;
  negodes?: InputMaybe<Array<InputMaybe<ComponentProjectsNegodesInput>>>;
  negom?: InputMaybe<Array<InputMaybe<ComponentProjectsNegomInput>>>;
  negopromo?: InputMaybe<Array<InputMaybe<ComponentDesisionNegopromoInput>>>;
  negos?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  negostip?: InputMaybe<Array<InputMaybe<ComponentDesisionNegostipendInput>>>;
  newCodeLicense?: InputMaybe<Scalars['String']['input']>;
  newCodeLicenseYears?: InputMaybe<Scalars['Int']['input']>;
  newDormancyDays?: InputMaybe<Scalars['Int']['input']>;
  newFlink?: InputMaybe<Scalars['String']['input']>;
  newHours?: InputMaybe<Scalars['Int']['input']>;
  newLook?: InputMaybe<Scalars['JSON']['input']>;
  newNameKind?: InputMaybe<Scalars['String']['input']>;
  newPlaybook?: InputMaybe<Scalars['String']['input']>;
  newPromoPolicy?: InputMaybe<Scalars['JSON']['input']>;
  newSlug?: InputMaybe<Scalars['String']['input']>;
  newSplitRule?: InputMaybe<Scalars['JSON']['input']>;
  newWlink?: InputMaybe<Scalars['String']['input']>;
  newname?: InputMaybe<Scalars['String']['input']>;
  newpic?: InputMaybe<Scalars['ID']['input']>;
  newprides?: InputMaybe<Scalars['String']['input']>;
  newpubdes?: InputMaybe<Scalars['String']['input']>;
  playbookDoc?: InputMaybe<Scalars['ID']['input']>;
  playbookRole?: InputMaybe<Scalars['ID']['input']>;
  pluginChange?: InputMaybe<Scalars['JSON']['input']>;
  projects?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  promotion?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  question?: InputMaybe<Scalars['JSON']['input']>;
  questionRef?: InputMaybe<Scalars['String']['input']>;
  receiptDeal?: InputMaybe<Scalars['ID']['input']>;
  rikma_event?: InputMaybe<Scalars['ID']['input']>;
  rikma_stake?: InputMaybe<Scalars['ID']['input']>;
  sale?: InputMaybe<Scalars['ID']['input']>;
  stipFunder?: InputMaybe<Scalars['ID']['input']>;
  stipRecipient?: InputMaybe<Scalars['ID']['input']>;
  stipendPledge?: InputMaybe<Scalars['ID']['input']>;
  stipendProgram?: InputMaybe<Scalars['ID']['input']>;
  swapDeadline?: InputMaybe<Scalars['DateTime']['input']>;
  swapFrom?: InputMaybe<Scalars['ID']['input']>;
  swapGive?: InputMaybe<Scalars['ID']['input']>;
  swapPlan?: InputMaybe<Scalars['ID']['input']>;
  swapSilence?: InputMaybe<Scalars['Boolean']['input']>;
  swapStatus?: InputMaybe<Enum_Decision_Swapstatus>;
  swapTake?: InputMaybe<Scalars['ID']['input']>;
  swapTo?: InputMaybe<Scalars['ID']['input']>;
  targetKind?: InputMaybe<Enum_Decision_Targetkind>;
  timegrama?: InputMaybe<Scalars['ID']['input']>;
  timtoM?: InputMaybe<Scalars['String']['input']>;
  twitter?: InputMaybe<Scalars['String']['input']>;
  valluesadd?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  valluesles?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  votes?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  vots?: InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>;
  whatsapp?: InputMaybe<Scalars['String']['input']>;
};

export type DecisionRelationResponseCollection = {
  __typename?: 'DecisionRelationResponseCollection';
  data: Array<DecisionEntity>;
};

export type Deffinition = {
  __typename?: 'Deffinition';
  countries?: Maybe<CuntryRelationResponseCollection>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  deffinitionName: Scalars['String']['output'];
  free_people?: Maybe<ChezinRelationResponseCollection>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<DeffinitionRelationResponseCollection>;
  projects?: Maybe<ProjectRelationResponseCollection>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};


export type DeffinitionCountriesArgs = {
  filters?: InputMaybe<CuntryFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type DeffinitionFree_PeopleArgs = {
  filters?: InputMaybe<ChezinFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type DeffinitionLocalizationsArgs = {
  filters?: InputMaybe<DeffinitionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type DeffinitionProjectsArgs = {
  filters?: InputMaybe<ProjectFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type DeffinitionEntity = {
  __typename?: 'DeffinitionEntity';
  attributes?: Maybe<Deffinition>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type DeffinitionEntityResponse = {
  __typename?: 'DeffinitionEntityResponse';
  data?: Maybe<DeffinitionEntity>;
};

export type DeffinitionEntityResponseCollection = {
  __typename?: 'DeffinitionEntityResponseCollection';
  data: Array<DeffinitionEntity>;
  meta: ResponseCollectionMeta;
};

export type DeffinitionFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<DeffinitionFiltersInput>>>;
  countries?: InputMaybe<CuntryFiltersInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  deffinitionName?: InputMaybe<StringFilterInput>;
  free_people?: InputMaybe<ChezinFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<DeffinitionFiltersInput>;
  not?: InputMaybe<DeffinitionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<DeffinitionFiltersInput>>>;
  projects?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type DeffinitionInput = {
  countries?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  deffinitionName?: InputMaybe<Scalars['String']['input']>;
  free_people?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  projects?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
};

export type DeffinitionRelationResponseCollection = {
  __typename?: 'DeffinitionRelationResponseCollection';
  data: Array<DeffinitionEntity>;
};

export type DemoRequest = {
  __typename?: 'DemoRequest';
  callActId?: Maybe<Scalars['String']['output']>;
  coordActId?: Maybe<Scalars['String']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  email?: Maybe<Scalars['String']['output']>;
  goal?: Maybe<Scalars['String']['output']>;
  lang?: Maybe<Scalars['String']['output']>;
  meetingId?: Maybe<Scalars['String']['output']>;
  meetingLink?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  notes?: Maybe<Scalars['String']['output']>;
  page?: Maybe<Scalars['String']['output']>;
  phone?: Maybe<Scalars['String']['output']>;
  preferredTime?: Maybe<Scalars['String']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  scheduledAt?: Maybe<Scalars['DateTime']['output']>;
  source?: Maybe<Scalars['String']['output']>;
  status?: Maybe<Enum_Demorequest_Status>;
  timeMode?: Maybe<Enum_Demorequest_Timemode>;
  track?: Maybe<Enum_Demorequest_Track>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  userId?: Maybe<Scalars['String']['output']>;
};

export type DemoRequestEntity = {
  __typename?: 'DemoRequestEntity';
  attributes?: Maybe<DemoRequest>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type DemoRequestEntityResponse = {
  __typename?: 'DemoRequestEntityResponse';
  data?: Maybe<DemoRequestEntity>;
};

export type DemoRequestEntityResponseCollection = {
  __typename?: 'DemoRequestEntityResponseCollection';
  data: Array<DemoRequestEntity>;
  meta: ResponseCollectionMeta;
};

export type DemoRequestFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<DemoRequestFiltersInput>>>;
  callActId?: InputMaybe<StringFilterInput>;
  coordActId?: InputMaybe<StringFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  email?: InputMaybe<StringFilterInput>;
  goal?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  lang?: InputMaybe<StringFilterInput>;
  meetingId?: InputMaybe<StringFilterInput>;
  meetingLink?: InputMaybe<StringFilterInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<DemoRequestFiltersInput>;
  notes?: InputMaybe<StringFilterInput>;
  or?: InputMaybe<Array<InputMaybe<DemoRequestFiltersInput>>>;
  page?: InputMaybe<StringFilterInput>;
  phone?: InputMaybe<StringFilterInput>;
  preferredTime?: InputMaybe<StringFilterInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  scheduledAt?: InputMaybe<DateTimeFilterInput>;
  source?: InputMaybe<StringFilterInput>;
  status?: InputMaybe<StringFilterInput>;
  timeMode?: InputMaybe<StringFilterInput>;
  track?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  userId?: InputMaybe<StringFilterInput>;
};

export type DemoRequestInput = {
  callActId?: InputMaybe<Scalars['String']['input']>;
  coordActId?: InputMaybe<Scalars['String']['input']>;
  email?: InputMaybe<Scalars['String']['input']>;
  goal?: InputMaybe<Scalars['String']['input']>;
  lang?: InputMaybe<Scalars['String']['input']>;
  meetingId?: InputMaybe<Scalars['String']['input']>;
  meetingLink?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  notes?: InputMaybe<Scalars['String']['input']>;
  page?: InputMaybe<Scalars['String']['input']>;
  phone?: InputMaybe<Scalars['String']['input']>;
  preferredTime?: InputMaybe<Scalars['String']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  scheduledAt?: InputMaybe<Scalars['DateTime']['input']>;
  source?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<Enum_Demorequest_Status>;
  timeMode?: InputMaybe<Enum_Demorequest_Timemode>;
  track?: InputMaybe<Enum_Demorequest_Track>;
  userId?: InputMaybe<Scalars['String']['input']>;
};

export type DiscoveryPref = {
  __typename?: 'DiscoveryPref';
  allowDrafts?: Maybe<Scalars['Boolean']['output']>;
  allowSendFor?: Maybe<Enum_Discoverypref_Allowsendfor>;
  channels?: Maybe<Scalars['JSON']['output']>;
  compensationAccept?: Maybe<Scalars['JSON']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  externalSearch?: Maybe<Scalars['Boolean']['output']>;
  maxPerWeek?: Maybe<Scalars['Int']['output']>;
  mode?: Maybe<Enum_Discoverypref_Mode>;
  offering?: Maybe<Scalars['String']['output']>;
  seeking?: Maybe<Scalars['String']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  user?: Maybe<UsersPermissionsUserEntityResponse>;
};

export type DiscoveryPrefEntity = {
  __typename?: 'DiscoveryPrefEntity';
  attributes?: Maybe<DiscoveryPref>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type DiscoveryPrefEntityResponse = {
  __typename?: 'DiscoveryPrefEntityResponse';
  data?: Maybe<DiscoveryPrefEntity>;
};

export type DiscoveryPrefEntityResponseCollection = {
  __typename?: 'DiscoveryPrefEntityResponseCollection';
  data: Array<DiscoveryPrefEntity>;
  meta: ResponseCollectionMeta;
};

export type DiscoveryPrefFiltersInput = {
  allowDrafts?: InputMaybe<BooleanFilterInput>;
  allowSendFor?: InputMaybe<StringFilterInput>;
  and?: InputMaybe<Array<InputMaybe<DiscoveryPrefFiltersInput>>>;
  channels?: InputMaybe<JsonFilterInput>;
  compensationAccept?: InputMaybe<JsonFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  externalSearch?: InputMaybe<BooleanFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  maxPerWeek?: InputMaybe<IntFilterInput>;
  mode?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<DiscoveryPrefFiltersInput>;
  offering?: InputMaybe<StringFilterInput>;
  or?: InputMaybe<Array<InputMaybe<DiscoveryPrefFiltersInput>>>;
  seeking?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  user?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type DiscoveryPrefInput = {
  allowDrafts?: InputMaybe<Scalars['Boolean']['input']>;
  allowSendFor?: InputMaybe<Enum_Discoverypref_Allowsendfor>;
  channels?: InputMaybe<Scalars['JSON']['input']>;
  compensationAccept?: InputMaybe<Scalars['JSON']['input']>;
  externalSearch?: InputMaybe<Scalars['Boolean']['input']>;
  maxPerWeek?: InputMaybe<Scalars['Int']['input']>;
  mode?: InputMaybe<Enum_Discoverypref_Mode>;
  offering?: InputMaybe<Scalars['String']['input']>;
  seeking?: InputMaybe<Scalars['String']['input']>;
  user?: InputMaybe<Scalars['ID']['input']>;
};

export enum Enum_Act_Hashivut {
  Green = 'green',
  Red = 'red',
  White = 'white',
  Yellow = 'yellow'
}

export enum Enum_Act_Source {
  Api = 'api',
  Automation = 'automation',
  Ui = 'ui'
}

export enum Enum_Amanaanswer_Because {
  Defence = 'defence',
  Other = 'other'
}

export enum Enum_Amanaproposal_Kind {
  Add = 'add',
  Drop = 'drop',
  Swap = 'swap',
  Whole = 'whole'
}

export enum Enum_Amanaproposal_Origin {
  Draft = 'draft',
  Visitor = 'visitor'
}

export enum Enum_Amanaproposal_State {
  Accepted = 'accepted',
  Declined = 'declined',
  Hidden = 'hidden',
  Open = 'open',
  Waiting = 'waiting'
}

export enum Enum_Amanasaying_Kind {
  Personal = 'personal',
  Quote = 'quote',
  Ready = 'ready'
}

export enum Enum_Amanasaying_State {
  Hidden = 'hidden',
  Private = 'private',
  Shown = 'shown',
  Waiting = 'waiting'
}

export enum Enum_Amanasignature_Endedby {
  Newer = 'newer',
  Withdrawn = 'withdrawn'
}

export enum Enum_Amanatext_Source {
  Machine = 'machine',
  Person = 'person'
}

export enum Enum_Amanatext_State {
  Candidate = 'candidate',
  Current = 'current',
  Past = 'past'
}

export enum Enum_Amanaversion_State {
  Candidate = 'candidate',
  Current = 'current',
  Past = 'past'
}

export enum Enum_Apikey_Env {
  Both = 'both',
  Live = 'live',
  Test = 'test'
}

export enum Enum_Argument_Authortype {
  Charter = 'charter',
  Guest = 'guest',
  Registered = 'registered'
}

export enum Enum_Argument_Stance {
  Con = 'con',
  Pro = 'pro'
}

export enum Enum_Assistantsession_Kind {
  Profile = 'profile',
  Rikma = 'rikma',
  Wish = 'wish'
}

export enum Enum_Assistantsession_Startedvia {
  Agent = 'agent',
  Site = 'site'
}

export enum Enum_Assistantsession_Status {
  Active = 'active',
  Applied = 'applied',
  Closed = 'closed',
  Pending = 'pending'
}

export enum Enum_Clause_Authortype {
  Charter = 'charter',
  Guest = 'guest',
  Registered = 'registered'
}

export enum Enum_Clause_Origin {
  Ai = 'ai',
  Human = 'human'
}

export enum Enum_Componentdesisionnegoarch_Hoursoutcome {
  Credit = 'credit',
  EndOfCycle = 'endOfCycle',
  Transfer = 'transfer',
  Waive = 'waive'
}

export enum Enum_Componentdesisionnegoarch_Kindof {
  Daily = 'daily',
  Monthly = 'monthly',
  PerUnit = 'perUnit',
  Rent = 'rent',
  Total = 'total',
  Yearly = 'yearly'
}

export enum Enum_Componentdesisionnegoarch_Mode {
  Archive = 'archive',
  Keep = 'keep'
}

export enum Enum_Componentdesisionnegom_Kindof {
  Daily = 'daily',
  Monthly = 'monthly',
  PerUnit = 'perUnit',
  Rent = 'rent',
  Total = 'total',
  Yearly = 'yearly'
}

export enum Enum_Componentdesisionnegopromo_Kind {
  Bundle = 'bundle',
  Bxgy = 'bxgy',
  Item = 'item',
  Store = 'store',
  Threshold = 'threshold'
}

export enum Enum_Componentdesisionnegopromo_Mode {
  End = 'end',
  Propose = 'propose'
}

export enum Enum_Componentdesisionnegostipend_Mode {
  Advance = 'advance',
  Equity = 'equity',
  Gift = 'gift'
}

export enum Enum_Componentdesisionnegostipend_Recourse {
  NonRecourse = 'nonRecourse',
  Personal = 'personal'
}

export enum Enum_Componentdesisionnegostipend_Scope {
  AllMissions = 'allMissions',
  SelectedMissions = 'selectedMissions',
  SingleMission = 'singleMission'
}

export enum Enum_Componenteventssession_Room {
  External = 'external',
  Meetings = 'meetings'
}

export enum Enum_Componenteventssession_State {
  Cancelled = 'cancelled',
  Done = 'done',
  Full = 'full',
  Open = 'open'
}

export enum Enum_Componentnewextractedmissions_Importance {
  Must = 'must',
  Nice = 'nice'
}

export enum Enum_Componentnewextractedresources_Importance {
  Must = 'must',
  Nice = 'nice'
}

export enum Enum_Componentnewextractedresources_Kindof {
  Daily = 'daily',
  Monthly = 'monthly',
  Total = 'total',
  Unlimited = 'unlimited',
  Yearly = 'yearly'
}

export enum Enum_Componentnewlocation_Location_Mode {
  Hybrid = 'hybrid',
  Online = 'online',
  Onsite = 'onsite',
  Unspecified = 'unspecified'
}

export enum Enum_Componentnewnegom_Kindof {
  Daily = 'daily',
  Monthly = 'monthly',
  PerUnit = 'perUnit',
  Rent = 'rent',
  Yearly = 'yearly'
}

export enum Enum_Componentnewwillingnessentries_Item_Kind {
  CoveredMission = 'covered_mission',
  CoveredResource = 'covered_resource',
  Proposal = 'proposal'
}

export enum Enum_Componentprojectsatcostentry_Status {
  Agreed = 'agreed',
  Countered = 'countered',
  Reported = 'reported'
}

export enum Enum_Componentprojectshandoff_Phase {
  Blocked = 'blocked',
  Done = 'done',
  Plan = 'plan',
  Progress = 'progress',
  Return = 'return'
}

export enum Enum_Componentprojectshandoff_Via {
  Agent = 'agent',
  Site = 'site'
}

export enum Enum_Componentprojectsnegom_Kindof {
  Daily = 'daily',
  Monthly = 'monthly',
  PerUnit = 'perUnit',
  Rent = 'rent',
  Total = 'total',
  Yearly = 'yearly'
}

export enum Enum_Contentreport_Outcome {
  Changed = 'changed',
  Fine = 'fine',
  Hidden = 'hidden'
}

export enum Enum_Contentreport_Reason {
  Danger = 'danger',
  Hurtful = 'hurtful',
  Misleading = 'misleading',
  Other = 'other',
  Private = 'private',
  Spam = 'spam'
}

export enum Enum_Contentreport_Status {
  Answered = 'answered',
  Closed = 'closed',
  New = 'new',
  Talking = 'talking'
}

export enum Enum_Decision_Archscope {
  Archive = 'archive',
  Release = 'release'
}

export enum Enum_Decision_Archsource {
  Dormancy = 'dormancy',
  User = 'user'
}

export enum Enum_Decision_Kind {
  Address = 'address',
  ArchiveObject = 'archiveObject',
  CodeLicense = 'codeLicense',
  DealReceipt = 'dealReceipt',
  Discord = 'discord',
  DormtoM = 'dormtoM',
  Drive = 'drive',
  EditObject = 'editObject',
  Event = 'event',
  FulfillmentRule = 'fulfillmentRule',
  Github = 'github',
  Look = 'look',
  Name = 'name',
  NameKind = 'nameKind',
  NewFlink = 'newFlink',
  NewWlink = 'newWlink',
  PendMatana = 'pendMatana',
  Pic = 'pic',
  Playbook = 'playbook',
  Plugin = 'plugin',
  Prides = 'prides',
  PromoPolicy = 'promoPolicy',
  Promotion = 'promotion',
  Pubdes = 'pubdes',
  Question = 'question',
  RikmaStake = 'rikmaStake',
  SaleClaim = 'saleClaim',
  ShiftSwap = 'shiftSwap',
  SplitRule = 'splitRule',
  StipendPledge = 'stipendPledge',
  StipendProgram = 'stipendProgram',
  TimtoM = 'timtoM',
  Twitter = 'twitter',
  Vallueadd = 'vallueadd',
  Vallueles = 'vallueles',
  Whatsapp = 'whatsapp'
}

export enum Enum_Decision_Swapstatus {
  Done = 'done',
  Lapsed = 'lapsed',
  Open = 'open',
  Withdrawn = 'withdrawn'
}

export enum Enum_Decision_Targetkind {
  Matanot = 'matanot',
  MissionInProgress = 'missionInProgress',
  OpenMission = 'openMission',
  OpenResource = 'openResource',
  ResourceInProgress = 'resourceInProgress'
}

export enum Enum_Demorequest_Status {
  Closed = 'closed',
  Contacted = 'contacted',
  Met = 'met',
  New = 'new',
  Scheduled = 'scheduled'
}

export enum Enum_Demorequest_Timemode {
  Callback = 'callback',
  Flexible = 'flexible',
  Recorded = 'recorded',
  Scheduled = 'scheduled'
}

export enum Enum_Demorequest_Track {
  Curious = 'curious',
  Idea = 'idea',
  Partnership = 'partnership',
  Provider = 'provider'
}

export enum Enum_Discoverypref_Allowsendfor {
  EachTime = 'each_time',
  Never = 'never'
}

export enum Enum_Discoverypref_Mode {
  Active = 'active',
  Off = 'off',
  Passive = 'passive'
}

export enum Enum_Eventregistration_Status {
  Attended = 'attended',
  Cancelled = 'cancelled',
  NoShow = 'noShow',
  Registered = 'registered',
  Waitlist = 'waitlist'
}

export enum Enum_Forum_Spec {
  General = 'general',
  Spesifica = 'spesifica',
  Spesificm = 'spesificm'
}

export enum Enum_Fulfillmentstep_Batching {
  PerOrder = 'perOrder',
  Wave = 'wave'
}

export enum Enum_Fulfillmentstep_Consentstate {
  Active = 'active',
  Paused = 'paused',
  Proposed = 'proposed',
  Self = 'self'
}

export enum Enum_Fulfillmentstep_Effect {
  MarkFulfilled = 'markFulfilled',
  MarkShipped = 'markShipped',
  None = 'none'
}

export enum Enum_Fulfillmentstep_Per {
  Line = 'line',
  Order = 'order',
  Unit = 'unit'
}

export enum Enum_Fulfillmentstep_Routing {
  LeastOpen = 'leastOpen',
  OnShift = 'onShift',
  RoundRobin = 'roundRobin',
  Single = 'single'
}

export enum Enum_Fulfillmentstep_Scope {
  Category = 'category',
  Product = 'product',
  Rikma = 'rikma',
  Variant = 'variant'
}

export enum Enum_Fulfillmentstep_Target {
  Member = 'member',
  Mission = 'mission',
  Role = 'role'
}

export enum Enum_Growthprospect_Furthest {
  ActiveProvider = 'activeProvider',
  AwaitingApproval = 'awaitingApproval',
  Declined = 'declined',
  Discovered = 'discovered',
  DoNotContact = 'doNotContact',
  Interested = 'interested',
  InvitationReady = 'invitationReady',
  InvitationSent = 'invitationSent',
  Joined = 'joined',
  OnboardingStarted = 'onboardingStarted',
  ProfilePrepared = 'profilePrepared',
  Researched = 'researched',
  Researching = 'researching'
}

export enum Enum_Growthprospect_Lang {
  Ar = 'ar',
  En = 'en',
  Es = 'es',
  Fr = 'fr',
  He = 'he',
  Hi = 'hi',
  Ja = 'ja',
  Ru = 'ru',
  Zh = 'zh'
}

export enum Enum_Growthprospect_Stage {
  ActiveProvider = 'activeProvider',
  AwaitingApproval = 'awaitingApproval',
  Declined = 'declined',
  Discovered = 'discovered',
  DoNotContact = 'doNotContact',
  Interested = 'interested',
  InvitationReady = 'invitationReady',
  InvitationSent = 'invitationSent',
  Joined = 'joined',
  OnboardingStarted = 'onboardingStarted',
  ProfilePrepared = 'profilePrepared',
  Researched = 'researched',
  Researching = 'researching'
}

export enum Enum_Haluka_Adjustdirection {
  AsIs = 'as_is',
  Less = 'less',
  More = 'more'
}

export enum Enum_Haluka_Settledby {
  Mediator = 'mediator',
  Receiver = 'receiver',
  Silence = 'silence'
}

export enum Enum_Haluka_Transferstatus {
  Disputed = 'disputed',
  Due = 'due',
  Sent = 'sent',
  Settled = 'settled',
  Short = 'short'
}

export enum Enum_Issue_Origin {
  Ai = 'ai',
  Human = 'human'
}

export enum Enum_Leadactivity_Direction {
  In = 'in',
  Out = 'out'
}

export enum Enum_Leadactivity_Kind {
  Assign = 'assign',
  Call = 'call',
  Email = 'email',
  Event = 'event',
  Inbound = 'inbound',
  LinkOrder = 'linkOrder',
  Meeting = 'meeting',
  Note = 'note',
  Release = 'release',
  StatusChange = 'statusChange',
  System = 'system',
  Whatsapp = 'whatsapp'
}

export enum Enum_Lead_Pausedreason {
  Budget = 'budget',
  ChoseOther = 'choseOther',
  NoAnswer = 'noAnswer',
  NotFit = 'notFit',
  Other = 'other',
  Timing = 'timing'
}

export enum Enum_Lead_Source {
  Api = 'api',
  Bot = 'bot',
  Demo = 'demo',
  Event = 'event',
  Form = 'form',
  Import = 'import',
  Manual = 'manual',
  Quote = 'quote',
  Shop = 'shop'
}

export enum Enum_Lead_Status {
  Contacted = 'contacted',
  New = 'new',
  Offered = 'offered',
  Paused = 'paused',
  Spam = 'spam',
  Talking = 'talking',
  Won = 'won'
}

export enum Enum_Maagadmember_Status_Member {
  Active = 'active',
  Expired = 'expired',
  Interested = 'interested',
  Left = 'left',
  Signed = 'signed',
  Suggested = 'suggested',
  Waiting = 'waiting'
}

export enum Enum_Maagadmember_Visibility {
  Anonymous = 'anonymous',
  FirstName = 'first_name',
  Full = 'full'
}

export enum Enum_Maagadoffer_Below_Min_Mode {
  Absorb = 'absorb',
  Actual = 'actual'
}

export enum Enum_Maagadoffer_Recurrence {
  Biweekly = 'biweekly',
  Monthly = 'monthly',
  OneTime = 'one_time',
  Weekly = 'weekly'
}

export enum Enum_Maagadoffer_Status_Offer {
  Activated = 'activated',
  Expired = 'expired',
  Open = 'open',
  QuorumReached = 'quorum_reached',
  Withdrawn = 'withdrawn'
}

export enum Enum_Maagad_Origin {
  SupplierOffer = 'supplier_offer',
  SystemCluster = 'system_cluster',
  UserOpened = 'user_opened'
}

export enum Enum_Maagad_Scope {
  Global = 'global',
  Local = 'local',
  Regional = 'regional'
}

export enum Enum_Maagad_Status_Maagad {
  Activating = 'activating',
  Active = 'active',
  Closed = 'closed',
  Dormant = 'dormant',
  Forming = 'forming',
  Offered = 'offered',
  Visible = 'visible'
}

export enum Enum_Maap_Unit {
  Day = 'day',
  Hour = 'hour',
  Month = 'month',
  Unit = 'unit',
  Week = 'week',
  Year = 'year'
}

export enum Enum_Mashaabim_Kindof {
  Daily = 'daily',
  Monthly = 'monthly',
  PerUnit = 'perUnit',
  Rent = 'rent',
  Total = 'total',
  Yearly = 'yearly'
}

export enum Enum_Mashabetahalich_Accounting {
  Owned = 'owned',
  PerUse = 'perUse'
}

export enum Enum_Mashabetahalich_Kindof {
  Daily = 'daily',
  Monthly = 'monthly',
  PerUnit = 'perUnit',
  Rent = 'rent',
  Total = 'total',
  Yearly = 'yearly'
}

export enum Enum_Mashabetahalich_Lifecycle {
  Active = 'active',
  ArchiveProposed = 'archiveProposed',
  Archived = 'archived',
  Released = 'released'
}

export enum Enum_Mashabetahalich_Status_Mashab {
  Active = 'active',
  Cancelled = 'cancelled',
  Closed = 'closed',
  Draft = 'draft',
  Paused = 'paused'
}

export enum Enum_Mashabetahalich_Unit {
  Day = 'day',
  Hour = 'hour',
  Month = 'month',
  Unit = 'unit',
  Week = 'week',
  Year = 'year'
}

export enum Enum_Matanotpend_Status_Pend {
  Approved = 'approved',
  Expired = 'expired',
  Open = 'open',
  Rejected = 'rejected'
}

export enum Enum_Matanotrecipemission_Costshape {
  PerUnit = 'perUnit',
  Shared = 'shared',
  Stepped = 'stepped'
}

export enum Enum_Matanotrecipemission_Mode {
  ConsumeExisting = 'consumeExisting',
  CreateNew = 'createNew'
}

export enum Enum_Matanotreciperesource_Costshape {
  PerUnit = 'perUnit',
  Shared = 'shared',
  Stepped = 'stepped'
}

export enum Enum_Matanotreciperesource_Kindof {
  Daily = 'daily',
  Monthly = 'monthly',
  PerUnit = 'perUnit',
  Rent = 'rent',
  Total = 'total',
  Yearly = 'yearly'
}

export enum Enum_Matanotreciperesource_Mode {
  ConsumeExisting = 'consumeExisting',
  CreateNew = 'createNew',
  ReuseSp = 'reuseSp'
}

export enum Enum_Matanotreciperesource_Pricemode {
  AtCost = 'atCost',
  Fixed = 'fixed',
  None = 'none'
}

export enum Enum_Matanot_Kindof {
  Daily = 'daily',
  Monthly = 'monthly',
  Total = 'total',
  Unlimited = 'unlimited',
  Yearly = 'yearly'
}

export enum Enum_Matanot_Lifecycle {
  Active = 'active',
  ArchiveProposed = 'archiveProposed',
  Archived = 'archived',
  Released = 'released'
}

export enum Enum_Matanot_Origin {
  Personal = 'personal',
  Project = 'project',
  Wish = 'wish'
}

export enum Enum_Matanot_Pricingmode {
  Estimated = 'estimated',
  Fixed = 'fixed',
  Quote = 'quote'
}

export enum Enum_Matanot_Status_Of_Voting {
  Active = 'active',
  Archived = 'archived',
  Draft = 'draft',
  Voting = 'voting'
}

export enum Enum_Matchsuggestion_Kind {
  Mission = 'mission',
  Resource = 'resource'
}

export enum Enum_Matchsuggestion_Source {
  Backfill = 'backfill',
  Invited = 'invited',
  MissionCreated = 'missionCreated',
  ProfileUpdated = 'profileUpdated',
  ResourceCreated = 'resourceCreated'
}

export enum Enum_Matchsuggestion_Status {
  Applied = 'applied',
  DateBlocked = 'dateBlocked',
  Dismissed = 'dismissed',
  New = 'new',
  Notified = 'notified',
  Seen = 'seen'
}

export enum Enum_Mesimabetahalich_Lifecycle {
  Active = 'active',
  ArchiveProposed = 'archiveProposed',
  Archived = 'archived',
  Released = 'released'
}

export enum Enum_Mesimabetahalich_Stipendmode {
  Advance = 'advance',
  Equity = 'equity',
  Gift = 'gift'
}

export enum Enum_Message_Via {
  Agent = 'agent'
}

export enum Enum_Mission_Kindof {
  Admin = 'admin',
  Creative = 'creative',
  Digital = 'digital',
  Other = 'other',
  Physical = 'physical',
  SkillTask = 'skill_task'
}

export enum Enum_Negomash_Kindof {
  Daily = 'daily',
  Monthly = 'monthly',
  PerUnit = 'perUnit',
  Rent = 'rent',
  Total = 'total',
  Yearly = 'yearly'
}

export enum Enum_Negomash_Proposedby {
  Candidate = 'candidate',
  Project = 'project'
}

export enum Enum_Negomash_Status {
  Accepted = 'accepted',
  Countered = 'countered',
  Proposed = 'proposed',
  Rejected = 'rejected',
  Withdrawn = 'withdrawn'
}

export enum Enum_Negopendmission_Proposedby {
  Candidate = 'candidate',
  Project = 'project'
}

export enum Enum_Negopendmission_Status {
  Accepted = 'accepted',
  Countered = 'countered',
  Proposed = 'proposed',
  Rejected = 'rejected',
  Withdrawn = 'withdrawn'
}

export enum Enum_Negotiation_Status {
  Active = 'active',
  Completed = 'completed',
  Paused = 'paused'
}

export enum Enum_Negotiation_Visibility {
  Local = 'local',
  Private = 'private',
  Unlisted = 'unlisted'
}

export enum Enum_Nego_Kindof {
  Daily = 'daily',
  Monthly = 'monthly',
  Total = 'total',
  Unlimited = 'unlimited',
  Yearly = 'yearly'
}

export enum Enum_Openmashaabim_Kindof {
  Daily = 'daily',
  Monthly = 'monthly',
  PerUnit = 'perUnit',
  Rent = 'rent',
  Total = 'total',
  Yearly = 'yearly'
}

export enum Enum_Openmashaabim_Lifecycle {
  Active = 'active',
  ArchiveProposed = 'archiveProposed',
  Archived = 'archived',
  Released = 'released'
}

export enum Enum_Openmashaabim_Source {
  Concierge = 'concierge',
  Maagad = 'maagad',
  Project = 'project',
  SelfNomination = 'selfNomination',
  Stipend = 'stipend'
}

export enum Enum_Openmission_Lifecycle {
  Active = 'active',
  ArchiveProposed = 'archiveProposed',
  Archived = 'archived',
  Released = 'released'
}

export enum Enum_Openmission_Source {
  Concierge = 'concierge',
  Maagad = 'maagad',
  Project = 'project',
  SelfNomination = 'selfNomination'
}

export enum Enum_Openmission_Stipendmode {
  Advance = 'advance',
  Equity = 'equity',
  Gift = 'gift'
}

export enum Enum_Opportunity_Compensation {
  Barter = 'barter',
  Cash = 'cash',
  Equity = 'equity',
  Mixed = 'mixed',
  Unknown = 'unknown',
  Volunteer = 'volunteer'
}

export enum Enum_Opportunity_Contactpolicy {
  DirectOk = 'direct_ok',
  None = 'none',
  ViaSourceOnly = 'via_source_only'
}

export enum Enum_Opportunity_Feedback {
  NotRelevant = 'notRelevant',
  Relevant = 'relevant'
}

export enum Enum_Opportunity_Kind {
  Need = 'need',
  Offer = 'offer',
  Person = 'person',
  Project = 'project'
}

export enum Enum_Opportunity_Source {
  Agent = 'agent',
  Email = 'email',
  Feed = 'feed',
  Mcp = 'mcp',
  Paste = 'paste',
  Search = 'search',
  Webhook = 'webhook'
}

export enum Enum_Opportunity_Status {
  Acting = 'acting',
  Archived = 'archived',
  Converted = 'converted',
  New = 'new',
  Saved = 'saved'
}

export enum Enum_Opportunity_Trust {
  Self = 'self',
  Unverified = 'unverified',
  VerifiedSource = 'verified_source'
}

export enum Enum_Opportunity_Visibility {
  Private = 'private',
  Public = 'public',
  Rikma = 'rikma'
}

export enum Enum_Order_Deliverypreference {
  Contact = 'contact',
  Delivery = 'delivery',
  Digital = 'digital',
  Pickup = 'pickup'
}

export enum Enum_Order_Source {
  Api = 'api',
  Ui = 'ui'
}

export enum Enum_Order_Status {
  Accepted = 'accepted',
  Cancelled = 'cancelled',
  Fulfilled = 'fulfilled',
  Paid = 'paid',
  PendingPayment = 'pendingPayment',
  Priced = 'priced',
  Seen = 'seen',
  Sent = 'sent',
  Shipped = 'shipped'
}

export enum Enum_Outreach_Kind {
  Invite = 'invite',
  Pass = 'pass'
}

export enum Enum_Outreach_Status {
  Expired = 'expired',
  NotRelevant = 'notRelevant',
  Queued = 'queued',
  Seen = 'seen',
  Sent = 'sent'
}

export enum Enum_Pendm_Stipendmode {
  Advance = 'advance',
  Equity = 'equity',
  Gift = 'gift'
}

export enum Enum_Pledge_Status {
  Expired = 'expired',
  Matured = 'matured',
  Open = 'open',
  Paid = 'paid'
}

export enum Enum_Plugininstall_State {
  Active = 'active',
  Removed = 'removed'
}

export enum Enum_Plugin_State {
  Active = 'active',
  Pending = 'pending',
  Suspended = 'suspended'
}

export enum Enum_Pmash_Kindof {
  Daily = 'daily',
  Monthly = 'monthly',
  PerUnit = 'perUnit',
  Rent = 'rent',
  Total = 'total',
  Yearly = 'yearly'
}

export enum Enum_Position_Authortype {
  Charter = 'charter',
  Guest = 'guest',
  Registered = 'registered'
}

export enum Enum_Position_Kind {
  Opinion = 'opinion',
  ProposedSolution = 'proposed_solution'
}

export enum Enum_Position_Pole {
  Bottom = 'bottom',
  None = 'none',
  Pole = 'pole'
}

export enum Enum_Pricepoint_Source {
  Approved = 'approved',
  Promotion = 'promotion'
}

export enum Enum_Projectplanboard_Origin {
  Agent = 'agent',
  FreeText = 'freeText',
  Manual = 'manual',
  QuickScan = 'quickScan'
}

export enum Enum_Projectplanboard_Status {
  Active = 'active',
  Archived = 'archived',
  Expanded = 'expanded',
  Suggested = 'suggested'
}

export enum Enum_Projectplanitem_Imp {
  Must = 'must',
  Nice = 'nice'
}

export enum Enum_Projectplanitem_Kind {
  Act = 'act',
  Mission = 'mission',
  Note = 'note',
  Product = 'product',
  Resource = 'resource'
}

export enum Enum_Projectplanitem_Status {
  Accepted = 'accepted',
  Created = 'created',
  Dismissed = 'dismissed',
  Proposed = 'proposed'
}

export enum Enum_Projectrepo_Provider {
  Github = 'github'
}

export enum Enum_Projectrepo_Status {
  Active = 'active',
  Removed = 'removed',
  Suspended = 'suspended'
}

export enum Enum_Project_Codelicense {
  Apache = 'apache',
  Mit = 'mit',
  None = 'none',
  Rikma = 'rikma',
  RikmaDelayed = 'rikmaDelayed',
  RikmaShared = 'rikmaShared',
  RikmaSharedDelayed = 'rikmaSharedDelayed'
}

export enum Enum_Project_Joinpolicy {
  Light = 'light',
  Nego = 'nego',
  Open = 'open'
}

export enum Enum_Project_Namekind {
  Brand = 'brand',
  Descriptive = 'descriptive'
}

export enum Enum_Project_Restime {
  Feh = 'feh',
  Nsh = 'nsh',
  Sevend = 'sevend',
  Sth = 'sth'
}

export enum Enum_Project_Spirit {
  Commercial = 'commercial',
  Volunteer = 'volunteer'
}

export enum Enum_Project_Stipendpolicy {
  Bilateral = 'bilateral',
  Collective = 'collective',
  Off = 'off'
}

export enum Enum_Project_Supportpage {
  Members = 'members',
  Off = 'off',
  Public = 'public'
}

export enum Enum_Project_Timetop {
  Already = 'already',
  Month = 'month',
  More = 'more',
  Never = 'never',
  OneY = 'oneY',
  SixM = 'sixM',
  ThreeM = 'threeM',
  TwoY = 'twoY',
  Week = 'week'
}

export enum Enum_Promotion_Endedreason {
  Cap = 'cap',
  Early = 'early',
  Superseded = 'superseded',
  Time = 'time'
}

export enum Enum_Promotion_Kind {
  Bundle = 'bundle',
  Bxgy = 'bxgy',
  Item = 'item',
  Store = 'store',
  Threshold = 'threshold'
}

export enum Enum_Promotion_Status {
  Active = 'active',
  Ended = 'ended',
  Paused = 'paused',
  Proposed = 'proposed',
  Scheduled = 'scheduled'
}

export enum Enum_Providerprofile_Owner_Type {
  Project = 'project',
  User = 'user'
}

export enum Enum_Ratsonmatchjob_Mode {
  AiFull = 'ai_full',
  Keyword = 'keyword',
  Vector = 'vector'
}

export enum Enum_Ratsonproposal_Kind {
  CustomOffer = 'custom_offer',
  ExistingMatanot = 'existing_matanot',
  ExistingProject = 'existing_project',
  Partial = 'partial'
}

export enum Enum_Ratsonproposal_Pricingtrack {
  AtCost = 'atCost',
  Fixed = 'fixed'
}

export enum Enum_Ratsonproposal_Status_Proposal {
  Accepted = 'accepted',
  Expired = 'expired',
  Rejected = 'rejected',
  Suggested = 'suggested',
  Viewed = 'viewed'
}

export enum Enum_Ratsonshare_Role {
  Initiator = 'initiator',
  Joiner = 'joiner',
  Observer = 'observer'
}

export enum Enum_Ratsonshare_Status_Share {
  Active = 'active',
  Completed = 'completed',
  Left = 'left'
}

export enum Enum_Ratson_Access_Mode {
  FreeThreshold = 'free_threshold',
  PayToAccess = 'pay_to_access',
  Personal = 'personal'
}

export enum Enum_Ratson_Consensusrule {
  AgreersOnly = 'agreers_only',
  Unanimous = 'unanimous'
}

export enum Enum_Ratson_Joinkind {
  CommunityEvent = 'community_event',
  GroupPurchase = 'group_purchase',
  GroupTrip = 'group_trip',
  Other = 'other',
  PublicRenovation = 'public_renovation',
  RecurringSubscription = 'recurring_subscription',
  Solo = 'solo'
}

export enum Enum_Ratson_Partialconsensusfallback {
  AgreersOnly = 'agreers_only',
  Skip = 'skip',
  WillingnessPricing = 'willingness_pricing'
}

export enum Enum_Ratson_Pricingtrack {
  AtCost = 'atCost',
  Fixed = 'fixed'
}

export enum Enum_Ratson_Restime {
  Feh = 'feh',
  Nsh = 'nsh',
  Sevend = 'sevend',
  Sth = 'sth'
}

export enum Enum_Ratson_Share_Status {
  Cancelled = 'cancelled',
  Completed = 'completed',
  Executing = 'executing',
  Expired = 'expired',
  Locked = 'locked',
  Recruiting = 'recruiting'
}

export enum Enum_Ratson_Status_Ratson {
  Cancelled = 'cancelled',
  Draft = 'draft',
  Expired = 'expired',
  Fulfilled = 'fulfilled',
  Matching = 'matching',
  Negotiating = 'negotiating',
  Open = 'open'
}

export enum Enum_Ratson_Willingnessmodel {
  ManualSplit = 'manual_split',
  ParetoSum = 'pareto_sum',
  ProportionalCap = 'proportional_cap',
  VickreyLight = 'vickrey_light'
}

export enum Enum_Resourcebooking_Cancelreason {
  Conflict = 'conflict',
  Declined = 'declined',
  Expired = 'expired',
  Replaced = 'replaced',
  Withdrawn = 'withdrawn'
}

export enum Enum_Resourcebooking_Source {
  Blackout = 'blackout',
  Concierge = 'concierge',
  External = 'external',
  Personal = 'personal',
  Rikma = 'rikma'
}

export enum Enum_Resourcebooking_Status {
  Active = 'active',
  Cancelled = 'cancelled',
  Confirmed = 'confirmed',
  Done = 'done',
  Hold = 'hold'
}

export enum Enum_Rikmaevent_Kind {
  Meetup = 'meetup',
  OpenHouse = 'openHouse',
  Webinar = 'webinar',
  Workshop = 'workshop'
}

export enum Enum_Rikmaevent_Lifecycle {
  Active = 'active',
  ArchiveProposed = 'archiveProposed',
  Archived = 'archived',
  Released = 'released'
}

export enum Enum_Rikmaevent_Status {
  Closed = 'closed',
  Draft = 'draft',
  Proposed = 'proposed',
  Published = 'published'
}

export enum Enum_Rikmash_Kindof {
  Daily = 'daily',
  Monthly = 'monthly',
  PerUnit = 'perUnit',
  Rent = 'rent',
  Total = 'total',
  Yearly = 'yearly'
}

export enum Enum_Rikmastake_Status {
  Active = 'active',
  Ended = 'ended',
  Proposed = 'proposed'
}

export enum Enum_Rosterperiod_State {
  Cancelled = 'cancelled',
  Closed = 'closed',
  Draft = 'draft',
  Open = 'open'
}

export enum Enum_Sale_Confirmedby {
  Timeout = 'timeout',
  Vote = 'vote'
}

export enum Enum_Sale_Holderstatus {
  Confirmed = 'confirmed',
  Open = 'open',
  Self = 'self'
}

export enum Enum_Sale_Source {
  Api = 'api',
  Ui = 'ui'
}

export enum Enum_Sheirutfulfillment_Status_Process {
  Active = 'active',
  Completed = 'completed',
  Delivered = 'delivered',
  Pending = 'pending'
}

export enum Enum_Sheirutpend_Source {
  Api = 'api',
  Ui = 'ui'
}

export enum Enum_Sheirut_Pricingtrack {
  AtCost = 'atCost',
  Fixed = 'fixed'
}

export enum Enum_Shiftassignment_Source {
  Auto = 'auto',
  Cover = 'cover',
  Swap = 'swap',
  Volunteer = 'volunteer'
}

export enum Enum_Shiftassignment_State {
  Confirmed = 'confirmed',
  Done = 'done',
  Draft = 'draft',
  Released = 'released'
}

export enum Enum_Shiftavailability_Stance {
  Can = 'can',
  Cannot = 'cannot',
  IfNeeded = 'ifNeeded',
  Want = 'want'
}

export enum Enum_Shiftplan_Fairness {
  Commitments = 'commitments',
  Manual = 'manual'
}

export enum Enum_Shiftplan_Lifecycle {
  Active = 'active',
  ArchiveProposed = 'archiveProposed',
  Archived = 'archived',
  Released = 'released'
}

export enum Enum_Shiftplan_Status {
  Active = 'active',
  Paused = 'paused'
}

export enum Enum_Shift_State {
  Cancelled = 'cancelled',
  Done = 'done',
  Open = 'open',
  Rostered = 'rostered',
  Running = 'running'
}

export enum Enum_Sitereport_Status {
  InReview = 'in_review',
  New = 'new',
  Resolved = 'resolved'
}

export enum Enum_Sitereport_Type {
  Bug = 'bug',
  Contact = 'contact',
  Feature = 'feature',
  Partnership = 'partnership'
}

export enum Enum_Sitesharecontribution_Des_Status {
  Decided = 'decided',
  Pending = 'pending',
  Skipped = 'skipped'
}

export enum Enum_Sitesharecontribution_Direction {
  AsIs = 'as_is',
  Less = 'less',
  More = 'more'
}

export enum Enum_Spacedoc_Kind {
  File = 'file',
  Image = 'image',
  Link = 'link',
  Playbook = 'playbook'
}

export enum Enum_Spacedoc_Showto {
  Library = 'library',
  Members = 'members',
  Public = 'public'
}

export enum Enum_Sp_Availability {
  Consumable = 'consumable',
  Exclusive = 'exclusive',
  Pooled = 'pooled',
  Unlimited = 'unlimited'
}

export enum Enum_Sp_Granularity {
  Day = 'day',
  Hour = 'hour'
}

export enum Enum_Sp_Kindof {
  Daily = 'daily',
  Monthly = 'monthly',
  PerUnit = 'perUnit',
  Rent = 'rent',
  Total = 'total',
  Yearly = 'yearly'
}

export enum Enum_Sp_Offerscope {
  Both = 'both',
  Customers = 'customers',
  Rikma = 'rikma'
}

export enum Enum_Stipendpayment_Confirmedby {
  Recipient = 'recipient',
  Silence = 'silence'
}

export enum Enum_Stipendpayment_Mode {
  Advance = 'advance',
  Equity = 'equity',
  Gift = 'gift'
}

export enum Enum_Stipendpayment_Status {
  Cancelled = 'cancelled',
  Confirmed = 'confirmed',
  Pending = 'pending',
  Sent = 'sent'
}

export enum Enum_Stipendpledge_Initiatedby {
  Funder = 'funder',
  Member = 'member',
  Recipient = 'recipient'
}

export enum Enum_Stipendpledge_Mode {
  Advance = 'advance',
  Equity = 'equity',
  Gift = 'gift'
}

export enum Enum_Stipendpledge_Recourse {
  NonRecourse = 'nonRecourse',
  Personal = 'personal'
}

export enum Enum_Stipendpledge_Scope {
  AllMissions = 'allMissions',
  SelectedMissions = 'selectedMissions',
  SingleMission = 'singleMission'
}

export enum Enum_Stipendpledge_Status {
  Active = 'active',
  Closed = 'closed',
  Exhausted = 'exhausted',
  Proposed = 'proposed',
  Withdrawn = 'withdrawn'
}

export enum Enum_Stipendprogram_Mode {
  Advance = 'advance',
  Equity = 'equity',
  Gift = 'gift'
}

export enum Enum_Stipendprogram_Scope {
  AllMissions = 'allMissions',
  SelectedMissions = 'selectedMissions',
  SingleMission = 'singleMission'
}

export enum Enum_Stipendprogram_Status {
  Active = 'active',
  Closed = 'closed',
  Exhausted = 'exhausted',
  Proposed = 'proposed'
}

export enum Enum_Texttranslation_Engine {
  Gemini = 'gemini',
  Glossary = 'glossary',
  Human = 'human',
  Identity = 'identity'
}

export enum Enum_Texttranslation_Mode {
  Translate = 'translate',
  Transliterate = 'transliterate'
}

export enum Enum_Texttranslation_Quality {
  Machine = 'machine',
  Reviewed = 'reviewed'
}

export enum Enum_Texttranslation_Srclang {
  Ar = 'ar',
  En = 'en',
  Es = 'es',
  Fr = 'fr',
  He = 'he',
  Hi = 'hi',
  Ja = 'ja',
  Ru = 'ru',
  Zh = 'zh'
}

export enum Enum_Texttranslation_Tgtlang {
  Ar = 'ar',
  En = 'en',
  Es = 'es',
  Fr = 'fr',
  He = 'he',
  Hi = 'hi',
  Ja = 'ja',
  Ru = 'ru',
  Zh = 'zh'
}

export enum Enum_Tosplit_Planstate {
  Cancelled = 'cancelled',
  Empty = 'empty',
  Ran = 'ran',
  Waiting = 'waiting'
}

export enum Enum_Tosplit_Split_Origin {
  Equal = 'equal',
  Manual = 'manual',
  WillingnessPareto = 'willingness_pareto',
  WillingnessProportional = 'willingness_proportional',
  WillingnessVickrey = 'willingness_vickrey'
}

export enum Enum_Tosplit_Trigger {
  AgreedDate = 'agreedDate',
  Manual = 'manual',
  Scheduled = 'scheduled'
}

export enum Enum_Userspermissionsuser_Autotranslate {
  Always = 'always',
  Off = 'off',
  OnDemand = 'onDemand'
}

export enum Enum_Userspermissionsuser_Auto_Created_Via {
  Cv = 'cv',
  DescriptionAi = 'description_ai',
  Manual = 'manual',
  UrlScrape = 'url_scrape'
}

export enum Enum_Userspermissionsuser_Frd {
  Fri = 'fri',
  Mon = 'mon',
  Na = 'na',
  Shabat = 'shabat',
  Sun = 'sun',
  Teh = 'teh',
  Thu = 'thu',
  Wen = 'wen'
}

export enum Enum_Userspermissionsuser_Lang {
  Ar = 'ar',
  En = 'en',
  Es = 'es',
  Fr = 'fr',
  He = 'he',
  Hi = 'hi',
  Ja = 'ja',
  Ru = 'ru',
  Zh = 'zh'
}

export enum Enum_Userspermissionsuser_Onboarding_Status {
  Done = 'done',
  EmailConfirmed = 'email_confirmed',
  EmailPending = 'email_pending',
  ProfileBasic = 'profile_basic',
  ProfileFull = 'profile_full',
  SignedUp = 'signed_up'
}

export enum Enum_Userspermissionsuser_Onboarding_Track {
  Business = 'business',
  Provider = 'provider',
  Unset = 'unset'
}

export enum Enum_Vote_Item_Kind {
  CoveredMission = 'covered_mission',
  CoveredResource = 'covered_resource',
  Proposal = 'proposal'
}

export type EventRegistration = {
  __typename?: 'EventRegistration';
  answers?: Maybe<Scalars['JSON']['output']>;
  consentAt?: Maybe<Scalars['DateTime']['output']>;
  consentText?: Maybe<Scalars['String']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  email: Scalars['String']['output'];
  event: RikmaEventEntityResponse;
  joinedAt?: Maybe<Scalars['DateTime']['output']>;
  lang?: Maybe<Scalars['String']['output']>;
  lead?: Maybe<LeadEntityResponse>;
  name: Scalars['String']['output'];
  phone?: Maybe<Scalars['String']['output']>;
  project?: Maybe<ProjectEntityResponse>;
  ref?: Maybe<Scalars['String']['output']>;
  sent?: Maybe<Scalars['JSON']['output']>;
  sessionKey?: Maybe<Scalars['String']['output']>;
  sourceUrl?: Maybe<Scalars['String']['output']>;
  status?: Maybe<Enum_Eventregistration_Status>;
  token: Scalars['String']['output'];
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  user?: Maybe<UsersPermissionsUserEntityResponse>;
  utm?: Maybe<Scalars['JSON']['output']>;
};

export type EventRegistrationEntity = {
  __typename?: 'EventRegistrationEntity';
  attributes?: Maybe<EventRegistration>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type EventRegistrationEntityResponse = {
  __typename?: 'EventRegistrationEntityResponse';
  data?: Maybe<EventRegistrationEntity>;
};

export type EventRegistrationEntityResponseCollection = {
  __typename?: 'EventRegistrationEntityResponseCollection';
  data: Array<EventRegistrationEntity>;
  meta: ResponseCollectionMeta;
};

export type EventRegistrationFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<EventRegistrationFiltersInput>>>;
  answers?: InputMaybe<JsonFilterInput>;
  consentAt?: InputMaybe<DateTimeFilterInput>;
  consentText?: InputMaybe<StringFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  email?: InputMaybe<StringFilterInput>;
  event?: InputMaybe<RikmaEventFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  joinedAt?: InputMaybe<DateTimeFilterInput>;
  lang?: InputMaybe<StringFilterInput>;
  lead?: InputMaybe<LeadFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<EventRegistrationFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<EventRegistrationFiltersInput>>>;
  phone?: InputMaybe<StringFilterInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  ref?: InputMaybe<StringFilterInput>;
  sent?: InputMaybe<JsonFilterInput>;
  sessionKey?: InputMaybe<StringFilterInput>;
  sourceUrl?: InputMaybe<StringFilterInput>;
  status?: InputMaybe<StringFilterInput>;
  token?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  user?: InputMaybe<UsersPermissionsUserFiltersInput>;
  utm?: InputMaybe<JsonFilterInput>;
};

export type EventRegistrationInput = {
  answers?: InputMaybe<Scalars['JSON']['input']>;
  consentAt?: InputMaybe<Scalars['DateTime']['input']>;
  consentText?: InputMaybe<Scalars['String']['input']>;
  email?: InputMaybe<Scalars['String']['input']>;
  event?: InputMaybe<Scalars['ID']['input']>;
  joinedAt?: InputMaybe<Scalars['DateTime']['input']>;
  lang?: InputMaybe<Scalars['String']['input']>;
  lead?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  phone?: InputMaybe<Scalars['String']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  ref?: InputMaybe<Scalars['String']['input']>;
  sent?: InputMaybe<Scalars['JSON']['input']>;
  sessionKey?: InputMaybe<Scalars['String']['input']>;
  sourceUrl?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<Enum_Eventregistration_Status>;
  token?: InputMaybe<Scalars['String']['input']>;
  user?: InputMaybe<Scalars['ID']['input']>;
  utm?: InputMaybe<Scalars['JSON']['input']>;
};

export type EventRegistrationRelationResponseCollection = {
  __typename?: 'EventRegistrationRelationResponseCollection';
  data: Array<EventRegistrationEntity>;
};

export type FileInfoInput = {
  alternativeText?: InputMaybe<Scalars['String']['input']>;
  caption?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
};

export type Filtertag = {
  __typename?: 'Filtertag';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<FiltertagRelationResponseCollection>;
  name?: Maybe<Scalars['String']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_users?: Maybe<UsersPermissionsUserRelationResponseCollection>;
};


export type FiltertagLocalizationsArgs = {
  filters?: InputMaybe<FiltertagFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type FiltertagUsers_Permissions_UsersArgs = {
  filters?: InputMaybe<UsersPermissionsUserFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type FiltertagEntity = {
  __typename?: 'FiltertagEntity';
  attributes?: Maybe<Filtertag>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type FiltertagEntityResponse = {
  __typename?: 'FiltertagEntityResponse';
  data?: Maybe<FiltertagEntity>;
};

export type FiltertagEntityResponseCollection = {
  __typename?: 'FiltertagEntityResponseCollection';
  data: Array<FiltertagEntity>;
  meta: ResponseCollectionMeta;
};

export type FiltertagFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<FiltertagFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<FiltertagFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<FiltertagFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<FiltertagFiltersInput>>>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_users?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type FiltertagInput = {
  name?: InputMaybe<Scalars['String']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  users_permissions_users?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type FiltertagRelationResponseCollection = {
  __typename?: 'FiltertagRelationResponseCollection';
  data: Array<FiltertagEntity>;
};

export type Finiapruval = {
  __typename?: 'Finiapruval';
  archived?: Maybe<Scalars['Boolean']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  finnished_mission?: Maybe<FinnishedMissionEntityResponse>;
  forum?: Maybe<ForumEntityResponse>;
  isTimerSave?: Maybe<Scalars['Boolean']['output']>;
  iskvua?: Maybe<Scalars['Boolean']['output']>;
  mesimabetahalich?: Maybe<MesimabetahalichEntityResponse>;
  missname?: Maybe<Scalars['String']['output']>;
  month?: Maybe<Scalars['Date']['output']>;
  noofhours?: Maybe<Scalars['Float']['output']>;
  partofs?: Maybe<PartofRelationResponseCollection>;
  perhour?: Maybe<Scalars['Float']['output']>;
  project?: Maybe<ProjectEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  timegrama?: Maybe<TimegramaEntityResponse>;
  timer?: Maybe<TimerEntityResponse>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
  vots?: Maybe<Array<Maybe<ComponentProjectsVots>>>;
  what?: Maybe<UploadFileRelationResponseCollection>;
  why?: Maybe<Scalars['String']['output']>;
};


export type FiniapruvalPartofsArgs = {
  filters?: InputMaybe<PartofFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type FiniapruvalVotsArgs = {
  filters?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type FiniapruvalWhatArgs = {
  filters?: InputMaybe<UploadFileFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type FiniapruvalEntity = {
  __typename?: 'FiniapruvalEntity';
  attributes?: Maybe<Finiapruval>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type FiniapruvalEntityResponse = {
  __typename?: 'FiniapruvalEntityResponse';
  data?: Maybe<FiniapruvalEntity>;
};

export type FiniapruvalEntityResponseCollection = {
  __typename?: 'FiniapruvalEntityResponseCollection';
  data: Array<FiniapruvalEntity>;
  meta: ResponseCollectionMeta;
};

export type FiniapruvalFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<FiniapruvalFiltersInput>>>;
  archived?: InputMaybe<BooleanFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  finnished_mission?: InputMaybe<FinnishedMissionFiltersInput>;
  forum?: InputMaybe<ForumFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  isTimerSave?: InputMaybe<BooleanFilterInput>;
  iskvua?: InputMaybe<BooleanFilterInput>;
  mesimabetahalich?: InputMaybe<MesimabetahalichFiltersInput>;
  missname?: InputMaybe<StringFilterInput>;
  month?: InputMaybe<DateFilterInput>;
  noofhours?: InputMaybe<FloatFilterInput>;
  not?: InputMaybe<FiniapruvalFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<FiniapruvalFiltersInput>>>;
  partofs?: InputMaybe<PartofFiltersInput>;
  perhour?: InputMaybe<FloatFilterInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  timegrama?: InputMaybe<TimegramaFiltersInput>;
  timer?: InputMaybe<TimerFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
  vots?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  why?: InputMaybe<StringFilterInput>;
};

export type FiniapruvalInput = {
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  finnished_mission?: InputMaybe<Scalars['ID']['input']>;
  forum?: InputMaybe<Scalars['ID']['input']>;
  isTimerSave?: InputMaybe<Scalars['Boolean']['input']>;
  iskvua?: InputMaybe<Scalars['Boolean']['input']>;
  mesimabetahalich?: InputMaybe<Scalars['ID']['input']>;
  missname?: InputMaybe<Scalars['String']['input']>;
  month?: InputMaybe<Scalars['Date']['input']>;
  noofhours?: InputMaybe<Scalars['Float']['input']>;
  partofs?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  perhour?: InputMaybe<Scalars['Float']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  timegrama?: InputMaybe<Scalars['ID']['input']>;
  timer?: InputMaybe<Scalars['ID']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
  vots?: InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>;
  what?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  why?: InputMaybe<Scalars['String']['input']>;
};

export type FiniapruvalRelationResponseCollection = {
  __typename?: 'FiniapruvalRelationResponseCollection';
  data: Array<FiniapruvalEntity>;
};

export type FinnishedMission = {
  __typename?: 'FinnishedMission';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  descrip?: Maybe<Scalars['String']['output']>;
  finiapruvals?: Maybe<FiniapruvalRelationResponseCollection>;
  finish?: Maybe<Scalars['DateTime']['output']>;
  hearotMeyuchadot?: Maybe<Scalars['String']['output']>;
  idYesod?: Maybe<Scalars['Boolean']['output']>;
  isFinished?: Maybe<Scalars['Boolean']['output']>;
  isMust?: Maybe<Scalars['Boolean']['output']>;
  isNotFinished?: Maybe<Scalars['Boolean']['output']>;
  isglobal?: Maybe<Scalars['Boolean']['output']>;
  iskvua?: Maybe<Scalars['Boolean']['output']>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<FinnishedMissionRelationResponseCollection>;
  mesimabetahalich?: Maybe<MesimabetahalichEntityResponse>;
  mission?: Maybe<MissionEntityResponse>;
  missionName?: Maybe<Scalars['String']['output']>;
  month?: Maybe<Scalars['Date']['output']>;
  noofhours?: Maybe<Scalars['Float']['output']>;
  perhour?: Maybe<Scalars['Float']['output']>;
  project?: Maybe<ProjectEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  start?: Maybe<Scalars['DateTime']['output']>;
  tafkidims?: Maybe<TafkidimRelationResponseCollection>;
  total?: Maybe<Scalars['Float']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
  what?: Maybe<UploadFileRelationResponseCollection>;
  why?: Maybe<Scalars['String']['output']>;
};


export type FinnishedMissionFiniapruvalsArgs = {
  filters?: InputMaybe<FiniapruvalFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type FinnishedMissionLocalizationsArgs = {
  filters?: InputMaybe<FinnishedMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type FinnishedMissionTafkidimsArgs = {
  filters?: InputMaybe<TafkidimFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type FinnishedMissionWhatArgs = {
  filters?: InputMaybe<UploadFileFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type FinnishedMissionEntity = {
  __typename?: 'FinnishedMissionEntity';
  attributes?: Maybe<FinnishedMission>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type FinnishedMissionEntityResponse = {
  __typename?: 'FinnishedMissionEntityResponse';
  data?: Maybe<FinnishedMissionEntity>;
};

export type FinnishedMissionEntityResponseCollection = {
  __typename?: 'FinnishedMissionEntityResponseCollection';
  data: Array<FinnishedMissionEntity>;
  meta: ResponseCollectionMeta;
};

export type FinnishedMissionFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<FinnishedMissionFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  descrip?: InputMaybe<StringFilterInput>;
  finiapruvals?: InputMaybe<FiniapruvalFiltersInput>;
  finish?: InputMaybe<DateTimeFilterInput>;
  hearotMeyuchadot?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  idYesod?: InputMaybe<BooleanFilterInput>;
  isFinished?: InputMaybe<BooleanFilterInput>;
  isMust?: InputMaybe<BooleanFilterInput>;
  isNotFinished?: InputMaybe<BooleanFilterInput>;
  isglobal?: InputMaybe<BooleanFilterInput>;
  iskvua?: InputMaybe<BooleanFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<FinnishedMissionFiltersInput>;
  mesimabetahalich?: InputMaybe<MesimabetahalichFiltersInput>;
  mission?: InputMaybe<MissionFiltersInput>;
  missionName?: InputMaybe<StringFilterInput>;
  month?: InputMaybe<DateFilterInput>;
  noofhours?: InputMaybe<FloatFilterInput>;
  not?: InputMaybe<FinnishedMissionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<FinnishedMissionFiltersInput>>>;
  perhour?: InputMaybe<FloatFilterInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  start?: InputMaybe<DateTimeFilterInput>;
  tafkidims?: InputMaybe<TafkidimFiltersInput>;
  total?: InputMaybe<FloatFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
  why?: InputMaybe<StringFilterInput>;
};

export type FinnishedMissionInput = {
  descrip?: InputMaybe<Scalars['String']['input']>;
  finiapruvals?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  finish?: InputMaybe<Scalars['DateTime']['input']>;
  hearotMeyuchadot?: InputMaybe<Scalars['String']['input']>;
  idYesod?: InputMaybe<Scalars['Boolean']['input']>;
  isFinished?: InputMaybe<Scalars['Boolean']['input']>;
  isMust?: InputMaybe<Scalars['Boolean']['input']>;
  isNotFinished?: InputMaybe<Scalars['Boolean']['input']>;
  isglobal?: InputMaybe<Scalars['Boolean']['input']>;
  iskvua?: InputMaybe<Scalars['Boolean']['input']>;
  mesimabetahalich?: InputMaybe<Scalars['ID']['input']>;
  mission?: InputMaybe<Scalars['ID']['input']>;
  missionName?: InputMaybe<Scalars['String']['input']>;
  month?: InputMaybe<Scalars['Date']['input']>;
  noofhours?: InputMaybe<Scalars['Float']['input']>;
  perhour?: InputMaybe<Scalars['Float']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  start?: InputMaybe<Scalars['DateTime']['input']>;
  tafkidims?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  total?: InputMaybe<Scalars['Float']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
  what?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  why?: InputMaybe<Scalars['String']['input']>;
};

export type FinnishedMissionRelationResponseCollection = {
  __typename?: 'FinnishedMissionRelationResponseCollection';
  data: Array<FinnishedMissionEntity>;
};

export type FloatFilterInput = {
  and?: InputMaybe<Array<InputMaybe<Scalars['Float']['input']>>>;
  between?: InputMaybe<Array<InputMaybe<Scalars['Float']['input']>>>;
  contains?: InputMaybe<Scalars['Float']['input']>;
  containsi?: InputMaybe<Scalars['Float']['input']>;
  endsWith?: InputMaybe<Scalars['Float']['input']>;
  eq?: InputMaybe<Scalars['Float']['input']>;
  eqi?: InputMaybe<Scalars['Float']['input']>;
  gt?: InputMaybe<Scalars['Float']['input']>;
  gte?: InputMaybe<Scalars['Float']['input']>;
  in?: InputMaybe<Array<InputMaybe<Scalars['Float']['input']>>>;
  lt?: InputMaybe<Scalars['Float']['input']>;
  lte?: InputMaybe<Scalars['Float']['input']>;
  ne?: InputMaybe<Scalars['Float']['input']>;
  nei?: InputMaybe<Scalars['Float']['input']>;
  not?: InputMaybe<FloatFilterInput>;
  notContains?: InputMaybe<Scalars['Float']['input']>;
  notContainsi?: InputMaybe<Scalars['Float']['input']>;
  notIn?: InputMaybe<Array<InputMaybe<Scalars['Float']['input']>>>;
  notNull?: InputMaybe<Scalars['Boolean']['input']>;
  null?: InputMaybe<Scalars['Boolean']['input']>;
  or?: InputMaybe<Array<InputMaybe<Scalars['Float']['input']>>>;
  startsWith?: InputMaybe<Scalars['Float']['input']>;
};

export type Forum = {
  __typename?: 'Forum';
  acts?: Maybe<ActRelationResponseCollection>;
  askm?: Maybe<AskmEntityResponse>;
  asks?: Maybe<AskRelationResponseCollection>;
  askwant?: Maybe<AskwantEntityResponse>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  decisions?: Maybe<DecisionRelationResponseCollection>;
  done: Scalars['Boolean']['output'];
  finiapruvals?: Maybe<FiniapruvalRelationResponseCollection>;
  forum_last_seens?: Maybe<ForumLastSeenRelationResponseCollection>;
  haluka?: Maybe<HalukaEntityResponse>;
  lead?: Maybe<LeadEntityResponse>;
  maaps?: Maybe<MaapRelationResponseCollection>;
  mashabetahalich?: Maybe<MashabetahalichEntityResponse>;
  matanotpend?: Maybe<MatanotpendEntityResponse>;
  mesimabetahaliches?: Maybe<MesimabetahalichRelationResponseCollection>;
  messages?: Maybe<MessageRelationResponseCollection>;
  partofs?: Maybe<PartofRelationResponseCollection>;
  pendms?: Maybe<PendmRelationResponseCollection>;
  pgisha?: Maybe<PgishaEntityResponse>;
  pmashes?: Maybe<PmashRelationResponseCollection>;
  project?: Maybe<ProjectEntityResponse>;
  project_plan_boards?: Maybe<ProjectPlanBoardRelationResponseCollection>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  ratson?: Maybe<RatsonEntityResponse>;
  ratson_proposal?: Maybe<RatsonProposalEntityResponse>;
  sheirutpend?: Maybe<SheirutpendEntityResponse>;
  sheiruts?: Maybe<SheirutRelationResponseCollection>;
  spec?: Maybe<Enum_Forum_Spec>;
  subject?: Maybe<Scalars['String']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};


export type ForumActsArgs = {
  filters?: InputMaybe<ActFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ForumAsksArgs = {
  filters?: InputMaybe<AskFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ForumDecisionsArgs = {
  filters?: InputMaybe<DecisionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ForumFiniapruvalsArgs = {
  filters?: InputMaybe<FiniapruvalFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ForumForum_Last_SeensArgs = {
  filters?: InputMaybe<ForumLastSeenFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ForumMaapsArgs = {
  filters?: InputMaybe<MaapFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ForumMesimabetahalichesArgs = {
  filters?: InputMaybe<MesimabetahalichFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ForumMessagesArgs = {
  filters?: InputMaybe<MessageFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ForumPartofsArgs = {
  filters?: InputMaybe<PartofFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ForumPendmsArgs = {
  filters?: InputMaybe<PendmFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ForumPmashesArgs = {
  filters?: InputMaybe<PmashFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ForumProject_Plan_BoardsArgs = {
  filters?: InputMaybe<ProjectPlanBoardFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ForumSheirutsArgs = {
  filters?: InputMaybe<SheirutFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type ForumEntity = {
  __typename?: 'ForumEntity';
  attributes?: Maybe<Forum>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type ForumEntityResponse = {
  __typename?: 'ForumEntityResponse';
  data?: Maybe<ForumEntity>;
};

export type ForumEntityResponseCollection = {
  __typename?: 'ForumEntityResponseCollection';
  data: Array<ForumEntity>;
  meta: ResponseCollectionMeta;
};

export type ForumFiltersInput = {
  acts?: InputMaybe<ActFiltersInput>;
  and?: InputMaybe<Array<InputMaybe<ForumFiltersInput>>>;
  askm?: InputMaybe<AskmFiltersInput>;
  asks?: InputMaybe<AskFiltersInput>;
  askwant?: InputMaybe<AskwantFiltersInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  decisions?: InputMaybe<DecisionFiltersInput>;
  done?: InputMaybe<BooleanFilterInput>;
  finiapruvals?: InputMaybe<FiniapruvalFiltersInput>;
  forum_last_seens?: InputMaybe<ForumLastSeenFiltersInput>;
  haluka?: InputMaybe<HalukaFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  lead?: InputMaybe<LeadFiltersInput>;
  maaps?: InputMaybe<MaapFiltersInput>;
  mashabetahalich?: InputMaybe<MashabetahalichFiltersInput>;
  matanotpend?: InputMaybe<MatanotpendFiltersInput>;
  mesimabetahaliches?: InputMaybe<MesimabetahalichFiltersInput>;
  messages?: InputMaybe<MessageFiltersInput>;
  not?: InputMaybe<ForumFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ForumFiltersInput>>>;
  partofs?: InputMaybe<PartofFiltersInput>;
  pendms?: InputMaybe<PendmFiltersInput>;
  pgisha?: InputMaybe<PgishaFiltersInput>;
  pmashes?: InputMaybe<PmashFiltersInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  project_plan_boards?: InputMaybe<ProjectPlanBoardFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  ratson?: InputMaybe<RatsonFiltersInput>;
  ratson_proposal?: InputMaybe<RatsonProposalFiltersInput>;
  sheirutpend?: InputMaybe<SheirutpendFiltersInput>;
  sheiruts?: InputMaybe<SheirutFiltersInput>;
  spec?: InputMaybe<StringFilterInput>;
  subject?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type ForumInput = {
  acts?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  askm?: InputMaybe<Scalars['ID']['input']>;
  asks?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  askwant?: InputMaybe<Scalars['ID']['input']>;
  decisions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  done?: InputMaybe<Scalars['Boolean']['input']>;
  finiapruvals?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  forum_last_seens?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  haluka?: InputMaybe<Scalars['ID']['input']>;
  lead?: InputMaybe<Scalars['ID']['input']>;
  maaps?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  mashabetahalich?: InputMaybe<Scalars['ID']['input']>;
  matanotpend?: InputMaybe<Scalars['ID']['input']>;
  mesimabetahaliches?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  messages?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  partofs?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pendms?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pgisha?: InputMaybe<Scalars['ID']['input']>;
  pmashes?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  project?: InputMaybe<Scalars['ID']['input']>;
  project_plan_boards?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  ratson?: InputMaybe<Scalars['ID']['input']>;
  ratson_proposal?: InputMaybe<Scalars['ID']['input']>;
  sheirutpend?: InputMaybe<Scalars['ID']['input']>;
  sheiruts?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  spec?: InputMaybe<Enum_Forum_Spec>;
  subject?: InputMaybe<Scalars['String']['input']>;
};

export type ForumLastSeen = {
  __typename?: 'ForumLastSeen';
  archived?: Maybe<Scalars['Boolean']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  forum?: Maybe<ForumEntityResponse>;
  lastReadAt?: Maybe<Scalars['DateTime']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
};

export type ForumLastSeenEntity = {
  __typename?: 'ForumLastSeenEntity';
  attributes?: Maybe<ForumLastSeen>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type ForumLastSeenEntityResponse = {
  __typename?: 'ForumLastSeenEntityResponse';
  data?: Maybe<ForumLastSeenEntity>;
};

export type ForumLastSeenEntityResponseCollection = {
  __typename?: 'ForumLastSeenEntityResponseCollection';
  data: Array<ForumLastSeenEntity>;
  meta: ResponseCollectionMeta;
};

export type ForumLastSeenFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ForumLastSeenFiltersInput>>>;
  archived?: InputMaybe<BooleanFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  forum?: InputMaybe<ForumFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  lastReadAt?: InputMaybe<DateTimeFilterInput>;
  not?: InputMaybe<ForumLastSeenFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ForumLastSeenFiltersInput>>>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type ForumLastSeenInput = {
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  forum?: InputMaybe<Scalars['ID']['input']>;
  lastReadAt?: InputMaybe<Scalars['DateTime']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
};

export type ForumLastSeenRelationResponseCollection = {
  __typename?: 'ForumLastSeenRelationResponseCollection';
  data: Array<ForumLastSeenEntity>;
};

export type ForumRelationResponseCollection = {
  __typename?: 'ForumRelationResponseCollection';
  data: Array<ForumEntity>;
};

export type FulfillmentStep = {
  __typename?: 'FulfillmentStep';
  archived?: Maybe<Scalars['Boolean']['output']>;
  batching?: Maybe<Enum_Fulfillmentstep_Batching>;
  consentState?: Maybe<Enum_Fulfillmentstep_Consentstate>;
  consentedBy?: Maybe<UsersPermissionsUserRelationResponseCollection>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  decisions?: Maybe<DecisionRelationResponseCollection>;
  dueHours?: Maybe<Scalars['Int']['output']>;
  effect?: Maybe<Enum_Fulfillmentstep_Effect>;
  exportAddress?: Maybe<Scalars['Boolean']['output']>;
  fields?: Maybe<Scalars['JSON']['output']>;
  matanots?: Maybe<MatanotRelationResponseCollection>;
  member?: Maybe<UsersPermissionsUserEntityResponse>;
  mesimabetahalich?: Maybe<MesimabetahalichEntityResponse>;
  name: Scalars['String']['output'];
  per?: Maybe<Enum_Fulfillmentstep_Per>;
  position?: Maybe<Scalars['Int']['output']>;
  product_variants?: Maybe<ProductVariantRelationResponseCollection>;
  project: ProjectEntityResponse;
  proposedBy?: Maybe<UsersPermissionsUserEntityResponse>;
  routing?: Maybe<Enum_Fulfillmentstep_Routing>;
  scope?: Maybe<Enum_Fulfillmentstep_Scope>;
  tafkidim?: Maybe<TafkidimEntityResponse>;
  target: Enum_Fulfillmentstep_Target;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  waveAt?: Maybe<Scalars['String']['output']>;
  when?: Maybe<Scalars['JSON']['output']>;
};


export type FulfillmentStepConsentedByArgs = {
  filters?: InputMaybe<UsersPermissionsUserFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type FulfillmentStepDecisionsArgs = {
  filters?: InputMaybe<DecisionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type FulfillmentStepMatanotsArgs = {
  filters?: InputMaybe<MatanotFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type FulfillmentStepProduct_VariantsArgs = {
  filters?: InputMaybe<ProductVariantFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type FulfillmentStepEntity = {
  __typename?: 'FulfillmentStepEntity';
  attributes?: Maybe<FulfillmentStep>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type FulfillmentStepEntityResponse = {
  __typename?: 'FulfillmentStepEntityResponse';
  data?: Maybe<FulfillmentStepEntity>;
};

export type FulfillmentStepEntityResponseCollection = {
  __typename?: 'FulfillmentStepEntityResponseCollection';
  data: Array<FulfillmentStepEntity>;
  meta: ResponseCollectionMeta;
};

export type FulfillmentStepFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<FulfillmentStepFiltersInput>>>;
  archived?: InputMaybe<BooleanFilterInput>;
  batching?: InputMaybe<StringFilterInput>;
  consentState?: InputMaybe<StringFilterInput>;
  consentedBy?: InputMaybe<UsersPermissionsUserFiltersInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  decisions?: InputMaybe<DecisionFiltersInput>;
  dueHours?: InputMaybe<IntFilterInput>;
  effect?: InputMaybe<StringFilterInput>;
  exportAddress?: InputMaybe<BooleanFilterInput>;
  fields?: InputMaybe<JsonFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  matanots?: InputMaybe<MatanotFiltersInput>;
  member?: InputMaybe<UsersPermissionsUserFiltersInput>;
  mesimabetahalich?: InputMaybe<MesimabetahalichFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<FulfillmentStepFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<FulfillmentStepFiltersInput>>>;
  per?: InputMaybe<StringFilterInput>;
  position?: InputMaybe<IntFilterInput>;
  product_variants?: InputMaybe<ProductVariantFiltersInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  proposedBy?: InputMaybe<UsersPermissionsUserFiltersInput>;
  routing?: InputMaybe<StringFilterInput>;
  scope?: InputMaybe<StringFilterInput>;
  tafkidim?: InputMaybe<TafkidimFiltersInput>;
  target?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  waveAt?: InputMaybe<StringFilterInput>;
  when?: InputMaybe<JsonFilterInput>;
};

export type FulfillmentStepInput = {
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  batching?: InputMaybe<Enum_Fulfillmentstep_Batching>;
  consentState?: InputMaybe<Enum_Fulfillmentstep_Consentstate>;
  consentedBy?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  decisions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  dueHours?: InputMaybe<Scalars['Int']['input']>;
  effect?: InputMaybe<Enum_Fulfillmentstep_Effect>;
  exportAddress?: InputMaybe<Scalars['Boolean']['input']>;
  fields?: InputMaybe<Scalars['JSON']['input']>;
  matanots?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  member?: InputMaybe<Scalars['ID']['input']>;
  mesimabetahalich?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  per?: InputMaybe<Enum_Fulfillmentstep_Per>;
  position?: InputMaybe<Scalars['Int']['input']>;
  product_variants?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  project?: InputMaybe<Scalars['ID']['input']>;
  proposedBy?: InputMaybe<Scalars['ID']['input']>;
  routing?: InputMaybe<Enum_Fulfillmentstep_Routing>;
  scope?: InputMaybe<Enum_Fulfillmentstep_Scope>;
  tafkidim?: InputMaybe<Scalars['ID']['input']>;
  target?: InputMaybe<Enum_Fulfillmentstep_Target>;
  waveAt?: InputMaybe<Scalars['String']['input']>;
  when?: InputMaybe<Scalars['JSON']['input']>;
};

export type FxRate = {
  __typename?: 'FxRate';
  base: Scalars['String']['output'];
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  date: Scalars['String']['output'];
  fetchedAt?: Maybe<Scalars['DateTime']['output']>;
  rates: Scalars['JSON']['output'];
  source?: Maybe<Scalars['String']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type FxRateEntity = {
  __typename?: 'FxRateEntity';
  attributes?: Maybe<FxRate>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type FxRateEntityResponse = {
  __typename?: 'FxRateEntityResponse';
  data?: Maybe<FxRateEntity>;
};

export type FxRateEntityResponseCollection = {
  __typename?: 'FxRateEntityResponseCollection';
  data: Array<FxRateEntity>;
  meta: ResponseCollectionMeta;
};

export type FxRateFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<FxRateFiltersInput>>>;
  base?: InputMaybe<StringFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  date?: InputMaybe<StringFilterInput>;
  fetchedAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  not?: InputMaybe<FxRateFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<FxRateFiltersInput>>>;
  rates?: InputMaybe<JsonFilterInput>;
  source?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type FxRateInput = {
  base?: InputMaybe<Scalars['String']['input']>;
  date?: InputMaybe<Scalars['String']['input']>;
  fetchedAt?: InputMaybe<Scalars['DateTime']['input']>;
  rates?: InputMaybe<Scalars['JSON']['input']>;
  source?: InputMaybe<Scalars['String']['input']>;
};

export type GenericMorph = Act | Actt | AiKey | AmanaAnswer | AmanaIntention | AmanaProposal | AmanaSaying | AmanaSignature | AmanaText | AmanaVersion | ApiKey | Argument | Ask | Askm | Askwant | AssistantSession | Bakasha | Category | Chezin | Clause | ComponentDesisionEditPend | ComponentDesisionNegoarch | ComponentDesisionNegodes | ComponentDesisionNegom | ComponentDesisionNegopromo | ComponentDesisionNegostipend | ComponentEventsAgendaItem | ComponentEventsFaqItem | ComponentEventsSession | ComponentNewCoveredMissions | ComponentNewCoveredResources | ComponentNewEdits | ComponentNewExtractedMissions | ComponentNewExtractedResources | ComponentNewLocation | ComponentNewMeeting | ComponentNewMonter | ComponentNewNego | ComponentNewNegom | ComponentNewSeen | ComponentNewTimes | ComponentNewUserAndIshur | ComponentNewWillingnessEntries | ComponentProjectsAtCostEntry | ComponentProjectsChatre | ComponentProjectsConsumedMashabetahalichDeliveries | ComponentProjectsConsumedMissionHours | ComponentProjectsConsumedOpenMu | ComponentProjectsDeliveries | ComponentProjectsHandoff | ComponentProjectsHervachti | ComponentProjectsIGotMoney | ComponentProjectsMeeting | ComponentProjectsMonter | ComponentProjectsNegodes | ComponentProjectsNegom | ComponentProjectsPendmnego | ComponentProjectsShift | ComponentProjectsTaskdis | ComponentProjectsUsersOf | ComponentProjectsVots | ComponentShopOptionValue | ConsentEvent | ContentReport | ConventionText | Cuntry | Dea | Deal | Decision | Deffinition | DemoRequest | DiscoveryPref | EventRegistration | Filtertag | Finiapruval | FinnishedMission | Forum | ForumLastSeen | FulfillmentStep | FxRate | GrowthProspect | Haamada | Haamadapruv | Haluka | Hatzaa | Hazbaah | I18NLocale | Issue | Lead | LeadActivity | Maagad | MaagadMember | MaagadOffer | Maap | Machshir | Mashaabim | Mashabetahalich | Matanot | MatanotRecipeMission | MatanotRecipeResource | Matanotpend | Matbea | MatchSuggestion | Mesimabetahalich | Message | Mission | MissionOffer | Mode | Monter | Nego | NegoMash | Negopendmission | Negotiation | NoticeDismissal | NoticePref | OpenMashaabim | OpenMission | Opportunity | Order | OrderLine | Outreach | Partof | Pendm | Pgisha | Pgishauser | Pgishauserpend | Pledge | Plugin | PluginInstall | PluginRecord | Pmash | Position | PricePoint | ProductOption | ProductVariant | Project | ProjectPlanBoard | ProjectPlanItem | ProjectRepo | Promotion | ProviderProfile | Ratson | RatsonMatchJob | RatsonProposal | RatsonShare | ResourceBooking | Richtext | RikmaEvent | RikmaStake | Rikmash | RosterPeriod | Sale | SealedEnvelope | Seeder | Sheirut | SheirutFulfillment | Sheirutnego | Sheirutpend | Shift | ShiftAssignment | ShiftAvailability | ShiftPlan | Sidur | SiteReport | SiteShareContribution | Skill | Solution | Sp | SpaceDoc | StipendPayment | StipendPledge | StipendProgram | Tafkidim | TextTranslation | Tikunolam | Timegrama | Timer | Tosplit | Translate | UploadFile | UploadFolder | UserKey | UsersPermissionsPermission | UsersPermissionsRole | UsersPermissionsUser | Vallue | Vote | Want | WelcomTop | Whatandwhy | WorkWay | Yat | Zohar;

export type GrowthProspect = {
  __typename?: 'GrowthProspect';
  activity?: Maybe<Scalars['JSON']['output']>;
  category?: Maybe<Scalars['String']['output']>;
  city?: Maybe<Scalars['String']['output']>;
  country?: Maybe<Scalars['String']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  createdByUid?: Maybe<Scalars['String']['output']>;
  dedupeKeys?: Maybe<Scalars['JSON']['output']>;
  email?: Maybe<Scalars['String']['output']>;
  fieldSources?: Maybe<Scalars['JSON']['output']>;
  followUpAt?: Maybe<Scalars['DateTime']['output']>;
  furthest?: Maybe<Enum_Growthprospect_Furthest>;
  keywords?: Maybe<Scalars['JSON']['output']>;
  lang?: Maybe<Enum_Growthprospect_Lang>;
  name: Scalars['String']['output'];
  nextAction?: Maybe<Scalars['String']['output']>;
  notes?: Maybe<Scalars['String']['output']>;
  onboarding?: Maybe<Scalars['JSON']['output']>;
  openedAt?: Maybe<Scalars['DateTime']['output']>;
  outreach?: Maybe<Scalars['JSON']['output']>;
  phone?: Maybe<Scalars['String']['output']>;
  profile?: Maybe<Scalars['JSON']['output']>;
  region?: Maybe<Scalars['String']['output']>;
  research?: Maybe<Scalars['JSON']['output']>;
  rikmaId?: Maybe<Scalars['String']['output']>;
  services?: Maybe<Scalars['JSON']['output']>;
  size?: Maybe<Scalars['String']['output']>;
  sources?: Maybe<Scalars['JSON']['output']>;
  stage: Enum_Growthprospect_Stage;
  stageChangedAt?: Maybe<Scalars['DateTime']['output']>;
  uid: Scalars['String']['output'];
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  website?: Maybe<Scalars['String']['output']>;
};

export type GrowthProspectEntity = {
  __typename?: 'GrowthProspectEntity';
  attributes?: Maybe<GrowthProspect>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type GrowthProspectEntityResponse = {
  __typename?: 'GrowthProspectEntityResponse';
  data?: Maybe<GrowthProspectEntity>;
};

export type GrowthProspectEntityResponseCollection = {
  __typename?: 'GrowthProspectEntityResponseCollection';
  data: Array<GrowthProspectEntity>;
  meta: ResponseCollectionMeta;
};

export type GrowthProspectFiltersInput = {
  activity?: InputMaybe<JsonFilterInput>;
  and?: InputMaybe<Array<InputMaybe<GrowthProspectFiltersInput>>>;
  category?: InputMaybe<StringFilterInput>;
  city?: InputMaybe<StringFilterInput>;
  country?: InputMaybe<StringFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  createdByUid?: InputMaybe<StringFilterInput>;
  dedupeKeys?: InputMaybe<JsonFilterInput>;
  email?: InputMaybe<StringFilterInput>;
  fieldSources?: InputMaybe<JsonFilterInput>;
  followUpAt?: InputMaybe<DateTimeFilterInput>;
  furthest?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  keywords?: InputMaybe<JsonFilterInput>;
  lang?: InputMaybe<StringFilterInput>;
  name?: InputMaybe<StringFilterInput>;
  nextAction?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<GrowthProspectFiltersInput>;
  notes?: InputMaybe<StringFilterInput>;
  onboarding?: InputMaybe<JsonFilterInput>;
  openedAt?: InputMaybe<DateTimeFilterInput>;
  or?: InputMaybe<Array<InputMaybe<GrowthProspectFiltersInput>>>;
  outreach?: InputMaybe<JsonFilterInput>;
  phone?: InputMaybe<StringFilterInput>;
  profile?: InputMaybe<JsonFilterInput>;
  region?: InputMaybe<StringFilterInput>;
  research?: InputMaybe<JsonFilterInput>;
  rikmaId?: InputMaybe<StringFilterInput>;
  services?: InputMaybe<JsonFilterInput>;
  size?: InputMaybe<StringFilterInput>;
  sources?: InputMaybe<JsonFilterInput>;
  stage?: InputMaybe<StringFilterInput>;
  stageChangedAt?: InputMaybe<DateTimeFilterInput>;
  uid?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  website?: InputMaybe<StringFilterInput>;
};

export type GrowthProspectInput = {
  activity?: InputMaybe<Scalars['JSON']['input']>;
  category?: InputMaybe<Scalars['String']['input']>;
  city?: InputMaybe<Scalars['String']['input']>;
  country?: InputMaybe<Scalars['String']['input']>;
  createdByUid?: InputMaybe<Scalars['String']['input']>;
  dedupeKeys?: InputMaybe<Scalars['JSON']['input']>;
  email?: InputMaybe<Scalars['String']['input']>;
  fieldSources?: InputMaybe<Scalars['JSON']['input']>;
  followUpAt?: InputMaybe<Scalars['DateTime']['input']>;
  furthest?: InputMaybe<Enum_Growthprospect_Furthest>;
  keywords?: InputMaybe<Scalars['JSON']['input']>;
  lang?: InputMaybe<Enum_Growthprospect_Lang>;
  name?: InputMaybe<Scalars['String']['input']>;
  nextAction?: InputMaybe<Scalars['String']['input']>;
  notes?: InputMaybe<Scalars['String']['input']>;
  onboarding?: InputMaybe<Scalars['JSON']['input']>;
  openedAt?: InputMaybe<Scalars['DateTime']['input']>;
  outreach?: InputMaybe<Scalars['JSON']['input']>;
  phone?: InputMaybe<Scalars['String']['input']>;
  profile?: InputMaybe<Scalars['JSON']['input']>;
  region?: InputMaybe<Scalars['String']['input']>;
  research?: InputMaybe<Scalars['JSON']['input']>;
  rikmaId?: InputMaybe<Scalars['String']['input']>;
  services?: InputMaybe<Scalars['JSON']['input']>;
  size?: InputMaybe<Scalars['String']['input']>;
  sources?: InputMaybe<Scalars['JSON']['input']>;
  stage?: InputMaybe<Enum_Growthprospect_Stage>;
  stageChangedAt?: InputMaybe<Scalars['DateTime']['input']>;
  uid?: InputMaybe<Scalars['String']['input']>;
  website?: InputMaybe<Scalars['String']['input']>;
};

export type Haamada = {
  __typename?: 'Haamada';
  amount?: Maybe<Scalars['Float']['output']>;
  comition?: Maybe<Scalars['Float']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  haamadapruv?: Maybe<HaamadapruvEntityResponse>;
  isReturned: Scalars['Boolean']['output'];
  open_mashaabims?: Maybe<OpenMashaabimRelationResponseCollection>;
  project?: Maybe<ProjectEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  rikmashes?: Maybe<RikmashRelationResponseCollection>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
};


export type HaamadaOpen_MashaabimsArgs = {
  filters?: InputMaybe<OpenMashaabimFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type HaamadaRikmashesArgs = {
  filters?: InputMaybe<RikmashFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type HaamadaEntity = {
  __typename?: 'HaamadaEntity';
  attributes?: Maybe<Haamada>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type HaamadaEntityResponse = {
  __typename?: 'HaamadaEntityResponse';
  data?: Maybe<HaamadaEntity>;
};

export type HaamadaEntityResponseCollection = {
  __typename?: 'HaamadaEntityResponseCollection';
  data: Array<HaamadaEntity>;
  meta: ResponseCollectionMeta;
};

export type HaamadaFiltersInput = {
  amount?: InputMaybe<FloatFilterInput>;
  and?: InputMaybe<Array<InputMaybe<HaamadaFiltersInput>>>;
  comition?: InputMaybe<FloatFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  haamadapruv?: InputMaybe<HaamadapruvFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  isReturned?: InputMaybe<BooleanFilterInput>;
  not?: InputMaybe<HaamadaFiltersInput>;
  open_mashaabims?: InputMaybe<OpenMashaabimFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<HaamadaFiltersInput>>>;
  project?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  rikmashes?: InputMaybe<RikmashFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type HaamadaInput = {
  amount?: InputMaybe<Scalars['Float']['input']>;
  comition?: InputMaybe<Scalars['Float']['input']>;
  haamadapruv?: InputMaybe<Scalars['ID']['input']>;
  isReturned?: InputMaybe<Scalars['Boolean']['input']>;
  open_mashaabims?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  project?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  rikmashes?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
};

export type HaamadaRelationResponseCollection = {
  __typename?: 'HaamadaRelationResponseCollection';
  data: Array<HaamadaEntity>;
};

export type Haamadapruv = {
  __typename?: 'Haamadapruv';
  archived: Scalars['Boolean']['output'];
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  haamada?: Maybe<HaamadaEntityResponse>;
  open_mashaabim?: Maybe<OpenMashaabimEntityResponse>;
  project?: Maybe<ProjectEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  vots?: Maybe<Array<Maybe<ComponentProjectsVots>>>;
};


export type HaamadapruvVotsArgs = {
  filters?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type HaamadapruvEntity = {
  __typename?: 'HaamadapruvEntity';
  attributes?: Maybe<Haamadapruv>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type HaamadapruvEntityResponse = {
  __typename?: 'HaamadapruvEntityResponse';
  data?: Maybe<HaamadapruvEntity>;
};

export type HaamadapruvEntityResponseCollection = {
  __typename?: 'HaamadapruvEntityResponseCollection';
  data: Array<HaamadapruvEntity>;
  meta: ResponseCollectionMeta;
};

export type HaamadapruvFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<HaamadapruvFiltersInput>>>;
  archived?: InputMaybe<BooleanFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  haamada?: InputMaybe<HaamadaFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  not?: InputMaybe<HaamadapruvFiltersInput>;
  open_mashaabim?: InputMaybe<OpenMashaabimFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<HaamadapruvFiltersInput>>>;
  project?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  vots?: InputMaybe<ComponentProjectsVotsFiltersInput>;
};

export type HaamadapruvInput = {
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  haamada?: InputMaybe<Scalars['ID']['input']>;
  open_mashaabim?: InputMaybe<Scalars['ID']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  vots?: InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>;
};

export type HaamadapruvRelationResponseCollection = {
  __typename?: 'HaamadapruvRelationResponseCollection';
  data: Array<HaamadapruvEntity>;
};

export type Haluka = {
  __typename?: 'Haluka';
  adjustDirection?: Maybe<Enum_Haluka_Adjustdirection>;
  adjustReason?: Maybe<Scalars['String']['output']>;
  amount?: Maybe<Scalars['Float']['output']>;
  autoApproved?: Maybe<Scalars['Boolean']['output']>;
  chatre?: Maybe<Array<Maybe<ComponentProjectsChatre>>>;
  confirmed: Scalars['Boolean']['output'];
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  dueAt?: Maybe<Scalars['DateTime']['output']>;
  entryCurrency?: Maybe<Scalars['String']['output']>;
  entryRate?: Maybe<Scalars['Float']['output']>;
  forum?: Maybe<ForumEntityResponse>;
  isSiteShare?: Maybe<Scalars['Boolean']['output']>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<HalukaRelationResponseCollection>;
  matbea?: Maybe<MatbeaEntityResponse>;
  overdueAt?: Maybe<Scalars['DateTime']['output']>;
  project?: Maybe<ProjectEntityResponse>;
  proposedAmount?: Maybe<Scalars['Float']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  ratson_share?: Maybe<RatsonShareEntityResponse>;
  recive_project?: Maybe<ProjectEntityResponse>;
  senderconf?: Maybe<Scalars['Boolean']['output']>;
  settledAt?: Maybe<Scalars['DateTime']['output']>;
  settledBy?: Maybe<Enum_Haluka_Settledby>;
  sheirut?: Maybe<SheirutEntityResponse>;
  site_share_contribution?: Maybe<SiteShareContributionEntityResponse>;
  source_tosplit?: Maybe<TosplitEntityResponse>;
  stipend_payment?: Maybe<StipendPaymentEntityResponse>;
  timegrama?: Maybe<TimegramaEntityResponse>;
  topUpOf?: Maybe<HalukaEntityResponse>;
  topUps?: Maybe<HalukaRelationResponseCollection>;
  tosplit?: Maybe<TosplitEntityResponse>;
  transfer?: Maybe<Scalars['JSON']['output']>;
  transferStatus?: Maybe<Enum_Haluka_Transferstatus>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  userrecive?: Maybe<UsersPermissionsUserEntityResponse>;
  usersend?: Maybe<UsersPermissionsUserEntityResponse>;
  ushar?: Maybe<Scalars['Boolean']['output']>;
  want?: Maybe<WantEntityResponse>;
};


export type HalukaChatreArgs = {
  filters?: InputMaybe<ComponentProjectsChatreFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type HalukaLocalizationsArgs = {
  filters?: InputMaybe<HalukaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type HalukaTopUpsArgs = {
  filters?: InputMaybe<HalukaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type HalukaEntity = {
  __typename?: 'HalukaEntity';
  attributes?: Maybe<Haluka>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type HalukaEntityResponse = {
  __typename?: 'HalukaEntityResponse';
  data?: Maybe<HalukaEntity>;
};

export type HalukaEntityResponseCollection = {
  __typename?: 'HalukaEntityResponseCollection';
  data: Array<HalukaEntity>;
  meta: ResponseCollectionMeta;
};

export type HalukaFiltersInput = {
  adjustDirection?: InputMaybe<StringFilterInput>;
  adjustReason?: InputMaybe<StringFilterInput>;
  amount?: InputMaybe<FloatFilterInput>;
  and?: InputMaybe<Array<InputMaybe<HalukaFiltersInput>>>;
  autoApproved?: InputMaybe<BooleanFilterInput>;
  chatre?: InputMaybe<ComponentProjectsChatreFiltersInput>;
  confirmed?: InputMaybe<BooleanFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  dueAt?: InputMaybe<DateTimeFilterInput>;
  entryCurrency?: InputMaybe<StringFilterInput>;
  entryRate?: InputMaybe<FloatFilterInput>;
  forum?: InputMaybe<ForumFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  isSiteShare?: InputMaybe<BooleanFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<HalukaFiltersInput>;
  matbea?: InputMaybe<MatbeaFiltersInput>;
  not?: InputMaybe<HalukaFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<HalukaFiltersInput>>>;
  overdueAt?: InputMaybe<DateTimeFilterInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  proposedAmount?: InputMaybe<FloatFilterInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  ratson_share?: InputMaybe<RatsonShareFiltersInput>;
  recive_project?: InputMaybe<ProjectFiltersInput>;
  senderconf?: InputMaybe<BooleanFilterInput>;
  settledAt?: InputMaybe<DateTimeFilterInput>;
  settledBy?: InputMaybe<StringFilterInput>;
  sheirut?: InputMaybe<SheirutFiltersInput>;
  site_share_contribution?: InputMaybe<SiteShareContributionFiltersInput>;
  source_tosplit?: InputMaybe<TosplitFiltersInput>;
  stipend_payment?: InputMaybe<StipendPaymentFiltersInput>;
  timegrama?: InputMaybe<TimegramaFiltersInput>;
  topUpOf?: InputMaybe<HalukaFiltersInput>;
  topUps?: InputMaybe<HalukaFiltersInput>;
  tosplit?: InputMaybe<TosplitFiltersInput>;
  transfer?: InputMaybe<JsonFilterInput>;
  transferStatus?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  userrecive?: InputMaybe<UsersPermissionsUserFiltersInput>;
  usersend?: InputMaybe<UsersPermissionsUserFiltersInput>;
  ushar?: InputMaybe<BooleanFilterInput>;
  want?: InputMaybe<WantFiltersInput>;
};

export type HalukaInput = {
  adjustDirection?: InputMaybe<Enum_Haluka_Adjustdirection>;
  adjustReason?: InputMaybe<Scalars['String']['input']>;
  amount?: InputMaybe<Scalars['Float']['input']>;
  autoApproved?: InputMaybe<Scalars['Boolean']['input']>;
  chatre?: InputMaybe<Array<InputMaybe<ComponentProjectsChatreInput>>>;
  confirmed?: InputMaybe<Scalars['Boolean']['input']>;
  dueAt?: InputMaybe<Scalars['DateTime']['input']>;
  entryCurrency?: InputMaybe<Scalars['String']['input']>;
  entryRate?: InputMaybe<Scalars['Float']['input']>;
  forum?: InputMaybe<Scalars['ID']['input']>;
  isSiteShare?: InputMaybe<Scalars['Boolean']['input']>;
  matbea?: InputMaybe<Scalars['ID']['input']>;
  overdueAt?: InputMaybe<Scalars['DateTime']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  proposedAmount?: InputMaybe<Scalars['Float']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  ratson_share?: InputMaybe<Scalars['ID']['input']>;
  recive_project?: InputMaybe<Scalars['ID']['input']>;
  senderconf?: InputMaybe<Scalars['Boolean']['input']>;
  settledAt?: InputMaybe<Scalars['DateTime']['input']>;
  settledBy?: InputMaybe<Enum_Haluka_Settledby>;
  sheirut?: InputMaybe<Scalars['ID']['input']>;
  site_share_contribution?: InputMaybe<Scalars['ID']['input']>;
  source_tosplit?: InputMaybe<Scalars['ID']['input']>;
  stipend_payment?: InputMaybe<Scalars['ID']['input']>;
  timegrama?: InputMaybe<Scalars['ID']['input']>;
  topUpOf?: InputMaybe<Scalars['ID']['input']>;
  topUps?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  tosplit?: InputMaybe<Scalars['ID']['input']>;
  transfer?: InputMaybe<Scalars['JSON']['input']>;
  transferStatus?: InputMaybe<Enum_Haluka_Transferstatus>;
  userrecive?: InputMaybe<Scalars['ID']['input']>;
  usersend?: InputMaybe<Scalars['ID']['input']>;
  ushar?: InputMaybe<Scalars['Boolean']['input']>;
  want?: InputMaybe<Scalars['ID']['input']>;
};

export type HalukaRelationResponseCollection = {
  __typename?: 'HalukaRelationResponseCollection';
  data: Array<HalukaEntity>;
};

export type Hatzaa = {
  __typename?: 'Hatzaa';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  noofhours?: Maybe<Scalars['Float']['output']>;
  open_mission?: Maybe<OpenMissionEntityResponse>;
  perhoure?: Maybe<Scalars['Float']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  untilwhen?: Maybe<Scalars['DateTime']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
  vots?: Maybe<Array<Maybe<ComponentProjectsVots>>>;
};


export type HatzaaVotsArgs = {
  filters?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type HatzaaEntity = {
  __typename?: 'HatzaaEntity';
  attributes?: Maybe<Hatzaa>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type HatzaaEntityResponse = {
  __typename?: 'HatzaaEntityResponse';
  data?: Maybe<HatzaaEntity>;
};

export type HatzaaEntityResponseCollection = {
  __typename?: 'HatzaaEntityResponseCollection';
  data: Array<HatzaaEntity>;
  meta: ResponseCollectionMeta;
};

export type HatzaaFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<HatzaaFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  noofhours?: InputMaybe<FloatFilterInput>;
  not?: InputMaybe<HatzaaFiltersInput>;
  open_mission?: InputMaybe<OpenMissionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<HatzaaFiltersInput>>>;
  perhoure?: InputMaybe<FloatFilterInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  untilwhen?: InputMaybe<DateTimeFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
  vots?: InputMaybe<ComponentProjectsVotsFiltersInput>;
};

export type HatzaaInput = {
  noofhours?: InputMaybe<Scalars['Float']['input']>;
  open_mission?: InputMaybe<Scalars['ID']['input']>;
  perhoure?: InputMaybe<Scalars['Float']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  untilwhen?: InputMaybe<Scalars['DateTime']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
  vots?: InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>;
};

export type HatzaaRelationResponseCollection = {
  __typename?: 'HatzaaRelationResponseCollection';
  data: Array<HatzaaEntity>;
};

export type Hazbaah = {
  __typename?: 'Hazbaah';
  approved?: Maybe<Scalars['Boolean']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  votes?: Maybe<VoteRelationResponseCollection>;
};


export type HazbaahVotesArgs = {
  filters?: InputMaybe<VoteFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type HazbaahEntity = {
  __typename?: 'HazbaahEntity';
  attributes?: Maybe<Hazbaah>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type HazbaahEntityResponse = {
  __typename?: 'HazbaahEntityResponse';
  data?: Maybe<HazbaahEntity>;
};

export type HazbaahEntityResponseCollection = {
  __typename?: 'HazbaahEntityResponseCollection';
  data: Array<HazbaahEntity>;
  meta: ResponseCollectionMeta;
};

export type HazbaahFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<HazbaahFiltersInput>>>;
  approved?: InputMaybe<BooleanFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  not?: InputMaybe<HazbaahFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<HazbaahFiltersInput>>>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  votes?: InputMaybe<VoteFiltersInput>;
};

export type HazbaahInput = {
  approved?: InputMaybe<Scalars['Boolean']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  votes?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type I18NLocale = {
  __typename?: 'I18NLocale';
  code?: Maybe<Scalars['String']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  name?: Maybe<Scalars['String']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type I18NLocaleEntity = {
  __typename?: 'I18NLocaleEntity';
  attributes?: Maybe<I18NLocale>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type I18NLocaleEntityResponse = {
  __typename?: 'I18NLocaleEntityResponse';
  data?: Maybe<I18NLocaleEntity>;
};

export type I18NLocaleEntityResponseCollection = {
  __typename?: 'I18NLocaleEntityResponseCollection';
  data: Array<I18NLocaleEntity>;
  meta: ResponseCollectionMeta;
};

export type I18NLocaleFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<I18NLocaleFiltersInput>>>;
  code?: InputMaybe<StringFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<I18NLocaleFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<I18NLocaleFiltersInput>>>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type IdFilterInput = {
  and?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  between?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  contains?: InputMaybe<Scalars['ID']['input']>;
  containsi?: InputMaybe<Scalars['ID']['input']>;
  endsWith?: InputMaybe<Scalars['ID']['input']>;
  eq?: InputMaybe<Scalars['ID']['input']>;
  eqi?: InputMaybe<Scalars['ID']['input']>;
  gt?: InputMaybe<Scalars['ID']['input']>;
  gte?: InputMaybe<Scalars['ID']['input']>;
  in?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  lt?: InputMaybe<Scalars['ID']['input']>;
  lte?: InputMaybe<Scalars['ID']['input']>;
  ne?: InputMaybe<Scalars['ID']['input']>;
  nei?: InputMaybe<Scalars['ID']['input']>;
  not?: InputMaybe<IdFilterInput>;
  notContains?: InputMaybe<Scalars['ID']['input']>;
  notContainsi?: InputMaybe<Scalars['ID']['input']>;
  notIn?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  notNull?: InputMaybe<Scalars['Boolean']['input']>;
  null?: InputMaybe<Scalars['Boolean']['input']>;
  or?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  startsWith?: InputMaybe<Scalars['ID']['input']>;
};

export type IntFilterInput = {
  and?: InputMaybe<Array<InputMaybe<Scalars['Int']['input']>>>;
  between?: InputMaybe<Array<InputMaybe<Scalars['Int']['input']>>>;
  contains?: InputMaybe<Scalars['Int']['input']>;
  containsi?: InputMaybe<Scalars['Int']['input']>;
  endsWith?: InputMaybe<Scalars['Int']['input']>;
  eq?: InputMaybe<Scalars['Int']['input']>;
  eqi?: InputMaybe<Scalars['Int']['input']>;
  gt?: InputMaybe<Scalars['Int']['input']>;
  gte?: InputMaybe<Scalars['Int']['input']>;
  in?: InputMaybe<Array<InputMaybe<Scalars['Int']['input']>>>;
  lt?: InputMaybe<Scalars['Int']['input']>;
  lte?: InputMaybe<Scalars['Int']['input']>;
  ne?: InputMaybe<Scalars['Int']['input']>;
  nei?: InputMaybe<Scalars['Int']['input']>;
  not?: InputMaybe<IntFilterInput>;
  notContains?: InputMaybe<Scalars['Int']['input']>;
  notContainsi?: InputMaybe<Scalars['Int']['input']>;
  notIn?: InputMaybe<Array<InputMaybe<Scalars['Int']['input']>>>;
  notNull?: InputMaybe<Scalars['Boolean']['input']>;
  null?: InputMaybe<Scalars['Boolean']['input']>;
  or?: InputMaybe<Array<InputMaybe<Scalars['Int']['input']>>>;
  startsWith?: InputMaybe<Scalars['Int']['input']>;
};

export type Issue = {
  __typename?: 'Issue';
  clauses?: Maybe<ClauseRelationResponseCollection>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  negotiation?: Maybe<NegotiationEntityResponse>;
  order?: Maybe<Scalars['Int']['output']>;
  origin?: Maybe<Enum_Issue_Origin>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  title?: Maybe<Scalars['String']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};


export type IssueClausesArgs = {
  filters?: InputMaybe<ClauseFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type IssueEntity = {
  __typename?: 'IssueEntity';
  attributes?: Maybe<Issue>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type IssueEntityResponse = {
  __typename?: 'IssueEntityResponse';
  data?: Maybe<IssueEntity>;
};

export type IssueEntityResponseCollection = {
  __typename?: 'IssueEntityResponseCollection';
  data: Array<IssueEntity>;
  meta: ResponseCollectionMeta;
};

export type IssueFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<IssueFiltersInput>>>;
  clauses?: InputMaybe<ClauseFiltersInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  negotiation?: InputMaybe<NegotiationFiltersInput>;
  not?: InputMaybe<IssueFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<IssueFiltersInput>>>;
  order?: InputMaybe<IntFilterInput>;
  origin?: InputMaybe<StringFilterInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  title?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type IssueInput = {
  clauses?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  negotiation?: InputMaybe<Scalars['ID']['input']>;
  order?: InputMaybe<Scalars['Int']['input']>;
  origin?: InputMaybe<Enum_Issue_Origin>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  title?: InputMaybe<Scalars['String']['input']>;
};

export type IssueRelationResponseCollection = {
  __typename?: 'IssueRelationResponseCollection';
  data: Array<IssueEntity>;
};

export type JsonFilterInput = {
  and?: InputMaybe<Array<InputMaybe<Scalars['JSON']['input']>>>;
  between?: InputMaybe<Array<InputMaybe<Scalars['JSON']['input']>>>;
  contains?: InputMaybe<Scalars['JSON']['input']>;
  containsi?: InputMaybe<Scalars['JSON']['input']>;
  endsWith?: InputMaybe<Scalars['JSON']['input']>;
  eq?: InputMaybe<Scalars['JSON']['input']>;
  eqi?: InputMaybe<Scalars['JSON']['input']>;
  gt?: InputMaybe<Scalars['JSON']['input']>;
  gte?: InputMaybe<Scalars['JSON']['input']>;
  in?: InputMaybe<Array<InputMaybe<Scalars['JSON']['input']>>>;
  lt?: InputMaybe<Scalars['JSON']['input']>;
  lte?: InputMaybe<Scalars['JSON']['input']>;
  ne?: InputMaybe<Scalars['JSON']['input']>;
  nei?: InputMaybe<Scalars['JSON']['input']>;
  not?: InputMaybe<JsonFilterInput>;
  notContains?: InputMaybe<Scalars['JSON']['input']>;
  notContainsi?: InputMaybe<Scalars['JSON']['input']>;
  notIn?: InputMaybe<Array<InputMaybe<Scalars['JSON']['input']>>>;
  notNull?: InputMaybe<Scalars['Boolean']['input']>;
  null?: InputMaybe<Scalars['Boolean']['input']>;
  or?: InputMaybe<Array<InputMaybe<Scalars['JSON']['input']>>>;
  startsWith?: InputMaybe<Scalars['JSON']['input']>;
};

export type Lead = {
  __typename?: 'Lead';
  act?: Maybe<ActEntityResponse>;
  activities?: Maybe<LeadActivityRelationResponseCollection>;
  address?: Maybe<Scalars['String']['output']>;
  anonymizedAt?: Maybe<Scalars['DateTime']['output']>;
  city?: Maybe<Scalars['String']['output']>;
  consentAt?: Maybe<Scalars['DateTime']['output']>;
  consentText?: Maybe<Scalars['String']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  currencyCode?: Maybe<Scalars['String']['output']>;
  customer_user?: Maybe<UsersPermissionsUserEntityResponse>;
  dedupeKey?: Maybe<Scalars['String']['output']>;
  details?: Maybe<Scalars['JSON']['output']>;
  email?: Maybe<Scalars['String']['output']>;
  estimatedValue?: Maybe<Scalars['Float']['output']>;
  externalId?: Maybe<Scalars['String']['output']>;
  followUpAt?: Maybe<Scalars['DateTime']['output']>;
  forum?: Maybe<ForumEntityResponse>;
  lang?: Maybe<Scalars['String']['output']>;
  lastActivityAt?: Maybe<Scalars['DateTime']['output']>;
  message?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  nextAction?: Maybe<Scalars['String']['output']>;
  orders?: Maybe<OrderRelationResponseCollection>;
  organization?: Maybe<Scalars['String']['output']>;
  owner?: Maybe<UsersPermissionsUserEntityResponse>;
  pausedNote?: Maybe<Scalars['String']['output']>;
  pausedReason?: Maybe<Enum_Lead_Pausedreason>;
  phone?: Maybe<Scalars['String']['output']>;
  previousLead?: Maybe<LeadEntityResponse>;
  products?: Maybe<MatanotRelationResponseCollection>;
  project: ProjectEntityResponse;
  sales?: Maybe<SaleRelationResponseCollection>;
  sheirut?: Maybe<SheirutEntityResponse>;
  source?: Maybe<Enum_Lead_Source>;
  sourceKey?: Maybe<ApiKeyEntityResponse>;
  sourceLabel?: Maybe<Scalars['String']['output']>;
  sourceUrl?: Maybe<Scalars['String']['output']>;
  status?: Maybe<Enum_Lead_Status>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  utm?: Maybe<Scalars['JSON']['output']>;
  variant?: Maybe<ProductVariantEntityResponse>;
};


export type LeadActivitiesArgs = {
  filters?: InputMaybe<LeadActivityFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type LeadOrdersArgs = {
  filters?: InputMaybe<OrderFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type LeadProductsArgs = {
  filters?: InputMaybe<MatanotFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type LeadSalesArgs = {
  filters?: InputMaybe<SaleFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type LeadActivity = {
  __typename?: 'LeadActivity';
  actor?: Maybe<UsersPermissionsUserEntityResponse>;
  at?: Maybe<Scalars['DateTime']['output']>;
  body?: Maybe<Scalars['String']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  direction?: Maybe<Enum_Leadactivity_Direction>;
  fromStatus?: Maybe<Scalars['String']['output']>;
  kind: Enum_Leadactivity_Kind;
  lead: LeadEntityResponse;
  meetingId?: Maybe<Scalars['String']['output']>;
  toStatus?: Maybe<Scalars['String']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type LeadActivityEntity = {
  __typename?: 'LeadActivityEntity';
  attributes?: Maybe<LeadActivity>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type LeadActivityEntityResponse = {
  __typename?: 'LeadActivityEntityResponse';
  data?: Maybe<LeadActivityEntity>;
};

export type LeadActivityEntityResponseCollection = {
  __typename?: 'LeadActivityEntityResponseCollection';
  data: Array<LeadActivityEntity>;
  meta: ResponseCollectionMeta;
};

export type LeadActivityFiltersInput = {
  actor?: InputMaybe<UsersPermissionsUserFiltersInput>;
  and?: InputMaybe<Array<InputMaybe<LeadActivityFiltersInput>>>;
  at?: InputMaybe<DateTimeFilterInput>;
  body?: InputMaybe<StringFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  direction?: InputMaybe<StringFilterInput>;
  fromStatus?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  kind?: InputMaybe<StringFilterInput>;
  lead?: InputMaybe<LeadFiltersInput>;
  meetingId?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<LeadActivityFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<LeadActivityFiltersInput>>>;
  toStatus?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type LeadActivityInput = {
  actor?: InputMaybe<Scalars['ID']['input']>;
  at?: InputMaybe<Scalars['DateTime']['input']>;
  body?: InputMaybe<Scalars['String']['input']>;
  direction?: InputMaybe<Enum_Leadactivity_Direction>;
  fromStatus?: InputMaybe<Scalars['String']['input']>;
  kind?: InputMaybe<Enum_Leadactivity_Kind>;
  lead?: InputMaybe<Scalars['ID']['input']>;
  meetingId?: InputMaybe<Scalars['String']['input']>;
  toStatus?: InputMaybe<Scalars['String']['input']>;
};

export type LeadActivityRelationResponseCollection = {
  __typename?: 'LeadActivityRelationResponseCollection';
  data: Array<LeadActivityEntity>;
};

export type LeadEntity = {
  __typename?: 'LeadEntity';
  attributes?: Maybe<Lead>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type LeadEntityResponse = {
  __typename?: 'LeadEntityResponse';
  data?: Maybe<LeadEntity>;
};

export type LeadEntityResponseCollection = {
  __typename?: 'LeadEntityResponseCollection';
  data: Array<LeadEntity>;
  meta: ResponseCollectionMeta;
};

export type LeadFiltersInput = {
  act?: InputMaybe<ActFiltersInput>;
  activities?: InputMaybe<LeadActivityFiltersInput>;
  address?: InputMaybe<StringFilterInput>;
  and?: InputMaybe<Array<InputMaybe<LeadFiltersInput>>>;
  anonymizedAt?: InputMaybe<DateTimeFilterInput>;
  city?: InputMaybe<StringFilterInput>;
  consentAt?: InputMaybe<DateTimeFilterInput>;
  consentText?: InputMaybe<StringFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  currencyCode?: InputMaybe<StringFilterInput>;
  customer_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
  dedupeKey?: InputMaybe<StringFilterInput>;
  details?: InputMaybe<JsonFilterInput>;
  email?: InputMaybe<StringFilterInput>;
  estimatedValue?: InputMaybe<FloatFilterInput>;
  externalId?: InputMaybe<StringFilterInput>;
  followUpAt?: InputMaybe<DateTimeFilterInput>;
  forum?: InputMaybe<ForumFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  lang?: InputMaybe<StringFilterInput>;
  lastActivityAt?: InputMaybe<DateTimeFilterInput>;
  message?: InputMaybe<StringFilterInput>;
  name?: InputMaybe<StringFilterInput>;
  nextAction?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<LeadFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<LeadFiltersInput>>>;
  orders?: InputMaybe<OrderFiltersInput>;
  organization?: InputMaybe<StringFilterInput>;
  owner?: InputMaybe<UsersPermissionsUserFiltersInput>;
  pausedNote?: InputMaybe<StringFilterInput>;
  pausedReason?: InputMaybe<StringFilterInput>;
  phone?: InputMaybe<StringFilterInput>;
  previousLead?: InputMaybe<LeadFiltersInput>;
  products?: InputMaybe<MatanotFiltersInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  sales?: InputMaybe<SaleFiltersInput>;
  sheirut?: InputMaybe<SheirutFiltersInput>;
  source?: InputMaybe<StringFilterInput>;
  sourceKey?: InputMaybe<ApiKeyFiltersInput>;
  sourceLabel?: InputMaybe<StringFilterInput>;
  sourceUrl?: InputMaybe<StringFilterInput>;
  status?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  utm?: InputMaybe<JsonFilterInput>;
  variant?: InputMaybe<ProductVariantFiltersInput>;
};

export type LeadInput = {
  act?: InputMaybe<Scalars['ID']['input']>;
  activities?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  address?: InputMaybe<Scalars['String']['input']>;
  anonymizedAt?: InputMaybe<Scalars['DateTime']['input']>;
  city?: InputMaybe<Scalars['String']['input']>;
  consentAt?: InputMaybe<Scalars['DateTime']['input']>;
  consentText?: InputMaybe<Scalars['String']['input']>;
  currencyCode?: InputMaybe<Scalars['String']['input']>;
  customer_user?: InputMaybe<Scalars['ID']['input']>;
  dedupeKey?: InputMaybe<Scalars['String']['input']>;
  details?: InputMaybe<Scalars['JSON']['input']>;
  email?: InputMaybe<Scalars['String']['input']>;
  estimatedValue?: InputMaybe<Scalars['Float']['input']>;
  externalId?: InputMaybe<Scalars['String']['input']>;
  followUpAt?: InputMaybe<Scalars['DateTime']['input']>;
  forum?: InputMaybe<Scalars['ID']['input']>;
  lang?: InputMaybe<Scalars['String']['input']>;
  lastActivityAt?: InputMaybe<Scalars['DateTime']['input']>;
  message?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  nextAction?: InputMaybe<Scalars['String']['input']>;
  orders?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  organization?: InputMaybe<Scalars['String']['input']>;
  owner?: InputMaybe<Scalars['ID']['input']>;
  pausedNote?: InputMaybe<Scalars['String']['input']>;
  pausedReason?: InputMaybe<Enum_Lead_Pausedreason>;
  phone?: InputMaybe<Scalars['String']['input']>;
  previousLead?: InputMaybe<Scalars['ID']['input']>;
  products?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  project?: InputMaybe<Scalars['ID']['input']>;
  sales?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sheirut?: InputMaybe<Scalars['ID']['input']>;
  source?: InputMaybe<Enum_Lead_Source>;
  sourceKey?: InputMaybe<Scalars['ID']['input']>;
  sourceLabel?: InputMaybe<Scalars['String']['input']>;
  sourceUrl?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<Enum_Lead_Status>;
  utm?: InputMaybe<Scalars['JSON']['input']>;
  variant?: InputMaybe<Scalars['ID']['input']>;
};

export type LeadRelationResponseCollection = {
  __typename?: 'LeadRelationResponseCollection';
  data: Array<LeadEntity>;
};

export type LongFilterInput = {
  and?: InputMaybe<Array<InputMaybe<Scalars['Long']['input']>>>;
  between?: InputMaybe<Array<InputMaybe<Scalars['Long']['input']>>>;
  contains?: InputMaybe<Scalars['Long']['input']>;
  containsi?: InputMaybe<Scalars['Long']['input']>;
  endsWith?: InputMaybe<Scalars['Long']['input']>;
  eq?: InputMaybe<Scalars['Long']['input']>;
  eqi?: InputMaybe<Scalars['Long']['input']>;
  gt?: InputMaybe<Scalars['Long']['input']>;
  gte?: InputMaybe<Scalars['Long']['input']>;
  in?: InputMaybe<Array<InputMaybe<Scalars['Long']['input']>>>;
  lt?: InputMaybe<Scalars['Long']['input']>;
  lte?: InputMaybe<Scalars['Long']['input']>;
  ne?: InputMaybe<Scalars['Long']['input']>;
  nei?: InputMaybe<Scalars['Long']['input']>;
  not?: InputMaybe<LongFilterInput>;
  notContains?: InputMaybe<Scalars['Long']['input']>;
  notContainsi?: InputMaybe<Scalars['Long']['input']>;
  notIn?: InputMaybe<Array<InputMaybe<Scalars['Long']['input']>>>;
  notNull?: InputMaybe<Scalars['Boolean']['input']>;
  null?: InputMaybe<Scalars['Boolean']['input']>;
  or?: InputMaybe<Array<InputMaybe<Scalars['Long']['input']>>>;
  startsWith?: InputMaybe<Scalars['Long']['input']>;
};

export type Maagad = {
  __typename?: 'Maagad';
  canonical_desc?: Maybe<Scalars['String']['output']>;
  categories?: Maybe<CategoryRelationResponseCollection>;
  chat_forum?: Maybe<ForumEntityResponse>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  frequency?: Maybe<Scalars['String']['output']>;
  lat?: Maybe<Scalars['Float']['output']>;
  lng?: Maybe<Scalars['Float']['output']>;
  members?: Maybe<MaagadMemberRelationResponseCollection>;
  name?: Maybe<Scalars['String']['output']>;
  offers?: Maybe<MaagadOfferRelationResponseCollection>;
  open_mashaabims?: Maybe<OpenMashaabimRelationResponseCollection>;
  open_missions?: Maybe<OpenMissionRelationResponseCollection>;
  origin?: Maybe<Enum_Maagad_Origin>;
  pinecone_id?: Maybe<Scalars['String']['output']>;
  process?: Maybe<PartofEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  radius?: Maybe<Scalars['Long']['output']>;
  ratsons?: Maybe<RatsonRelationResponseCollection>;
  scope?: Maybe<Enum_Maagad_Scope>;
  status_maagad?: Maybe<Enum_Maagad_Status_Maagad>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  vallues?: Maybe<VallueRelationResponseCollection>;
  viability_hint?: Maybe<Scalars['Int']['output']>;
};


export type MaagadCategoriesArgs = {
  filters?: InputMaybe<CategoryFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MaagadMembersArgs = {
  filters?: InputMaybe<MaagadMemberFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MaagadOffersArgs = {
  filters?: InputMaybe<MaagadOfferFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MaagadOpen_MashaabimsArgs = {
  filters?: InputMaybe<OpenMashaabimFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MaagadOpen_MissionsArgs = {
  filters?: InputMaybe<OpenMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MaagadRatsonsArgs = {
  filters?: InputMaybe<RatsonFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MaagadValluesArgs = {
  filters?: InputMaybe<VallueFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type MaagadEntity = {
  __typename?: 'MaagadEntity';
  attributes?: Maybe<Maagad>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type MaagadEntityResponse = {
  __typename?: 'MaagadEntityResponse';
  data?: Maybe<MaagadEntity>;
};

export type MaagadEntityResponseCollection = {
  __typename?: 'MaagadEntityResponseCollection';
  data: Array<MaagadEntity>;
  meta: ResponseCollectionMeta;
};

export type MaagadFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<MaagadFiltersInput>>>;
  canonical_desc?: InputMaybe<StringFilterInput>;
  categories?: InputMaybe<CategoryFiltersInput>;
  chat_forum?: InputMaybe<ForumFiltersInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  frequency?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  lat?: InputMaybe<FloatFilterInput>;
  lng?: InputMaybe<FloatFilterInput>;
  members?: InputMaybe<MaagadMemberFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<MaagadFiltersInput>;
  offers?: InputMaybe<MaagadOfferFiltersInput>;
  open_mashaabims?: InputMaybe<OpenMashaabimFiltersInput>;
  open_missions?: InputMaybe<OpenMissionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<MaagadFiltersInput>>>;
  origin?: InputMaybe<StringFilterInput>;
  pinecone_id?: InputMaybe<StringFilterInput>;
  process?: InputMaybe<PartofFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  radius?: InputMaybe<LongFilterInput>;
  ratsons?: InputMaybe<RatsonFiltersInput>;
  scope?: InputMaybe<StringFilterInput>;
  status_maagad?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  vallues?: InputMaybe<VallueFiltersInput>;
  viability_hint?: InputMaybe<IntFilterInput>;
};

export type MaagadInput = {
  canonical_desc?: InputMaybe<Scalars['String']['input']>;
  categories?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  chat_forum?: InputMaybe<Scalars['ID']['input']>;
  frequency?: InputMaybe<Scalars['String']['input']>;
  lat?: InputMaybe<Scalars['Float']['input']>;
  lng?: InputMaybe<Scalars['Float']['input']>;
  members?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  name?: InputMaybe<Scalars['String']['input']>;
  offers?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  open_mashaabims?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  open_missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  origin?: InputMaybe<Enum_Maagad_Origin>;
  pinecone_id?: InputMaybe<Scalars['String']['input']>;
  process?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  radius?: InputMaybe<Scalars['Long']['input']>;
  ratsons?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  scope?: InputMaybe<Enum_Maagad_Scope>;
  status_maagad?: InputMaybe<Enum_Maagad_Status_Maagad>;
  vallues?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  viability_hint?: InputMaybe<Scalars['Int']['input']>;
};

export type MaagadMember = {
  __typename?: 'MaagadMember';
  amount_paid?: Maybe<Scalars['Float']['output']>;
  atcost_ceiling?: Maybe<Scalars['Float']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  envelope_at_sign?: Maybe<Scalars['Float']['output']>;
  joinedAt?: Maybe<Scalars['DateTime']['output']>;
  leftAt?: Maybe<Scalars['DateTime']['output']>;
  maagad?: Maybe<MaagadEntityResponse>;
  options?: Maybe<Scalars['JSON']['output']>;
  price_window_until?: Maybe<Scalars['DateTime']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  ratson?: Maybe<RatsonEntityResponse>;
  refund_due?: Maybe<Scalars['Float']['output']>;
  sheirutpend?: Maybe<SheirutpendEntityResponse>;
  signedAt?: Maybe<Scalars['DateTime']['output']>;
  signed_offer?: Maybe<MaagadOfferEntityResponse>;
  sponsor?: Maybe<Scalars['Boolean']['output']>;
  status_member?: Maybe<Enum_Maagadmember_Status_Member>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  user?: Maybe<UsersPermissionsUserEntityResponse>;
  visibility?: Maybe<Enum_Maagadmember_Visibility>;
  waitingSince?: Maybe<Scalars['DateTime']['output']>;
};

export type MaagadMemberEntity = {
  __typename?: 'MaagadMemberEntity';
  attributes?: Maybe<MaagadMember>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type MaagadMemberEntityResponse = {
  __typename?: 'MaagadMemberEntityResponse';
  data?: Maybe<MaagadMemberEntity>;
};

export type MaagadMemberEntityResponseCollection = {
  __typename?: 'MaagadMemberEntityResponseCollection';
  data: Array<MaagadMemberEntity>;
  meta: ResponseCollectionMeta;
};

export type MaagadMemberFiltersInput = {
  amount_paid?: InputMaybe<FloatFilterInput>;
  and?: InputMaybe<Array<InputMaybe<MaagadMemberFiltersInput>>>;
  atcost_ceiling?: InputMaybe<FloatFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  envelope_at_sign?: InputMaybe<FloatFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  joinedAt?: InputMaybe<DateTimeFilterInput>;
  leftAt?: InputMaybe<DateTimeFilterInput>;
  maagad?: InputMaybe<MaagadFiltersInput>;
  not?: InputMaybe<MaagadMemberFiltersInput>;
  options?: InputMaybe<JsonFilterInput>;
  or?: InputMaybe<Array<InputMaybe<MaagadMemberFiltersInput>>>;
  price_window_until?: InputMaybe<DateTimeFilterInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  ratson?: InputMaybe<RatsonFiltersInput>;
  refund_due?: InputMaybe<FloatFilterInput>;
  sheirutpend?: InputMaybe<SheirutpendFiltersInput>;
  signedAt?: InputMaybe<DateTimeFilterInput>;
  signed_offer?: InputMaybe<MaagadOfferFiltersInput>;
  sponsor?: InputMaybe<BooleanFilterInput>;
  status_member?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  user?: InputMaybe<UsersPermissionsUserFiltersInput>;
  visibility?: InputMaybe<StringFilterInput>;
  waitingSince?: InputMaybe<DateTimeFilterInput>;
};

export type MaagadMemberInput = {
  amount_paid?: InputMaybe<Scalars['Float']['input']>;
  atcost_ceiling?: InputMaybe<Scalars['Float']['input']>;
  envelope_at_sign?: InputMaybe<Scalars['Float']['input']>;
  joinedAt?: InputMaybe<Scalars['DateTime']['input']>;
  leftAt?: InputMaybe<Scalars['DateTime']['input']>;
  maagad?: InputMaybe<Scalars['ID']['input']>;
  options?: InputMaybe<Scalars['JSON']['input']>;
  price_window_until?: InputMaybe<Scalars['DateTime']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  ratson?: InputMaybe<Scalars['ID']['input']>;
  refund_due?: InputMaybe<Scalars['Float']['input']>;
  sheirutpend?: InputMaybe<Scalars['ID']['input']>;
  signedAt?: InputMaybe<Scalars['DateTime']['input']>;
  signed_offer?: InputMaybe<Scalars['ID']['input']>;
  sponsor?: InputMaybe<Scalars['Boolean']['input']>;
  status_member?: InputMaybe<Enum_Maagadmember_Status_Member>;
  user?: InputMaybe<Scalars['ID']['input']>;
  visibility?: InputMaybe<Enum_Maagadmember_Visibility>;
  waitingSince?: InputMaybe<Scalars['DateTime']['input']>;
};

export type MaagadMemberRelationResponseCollection = {
  __typename?: 'MaagadMemberRelationResponseCollection';
  data: Array<MaagadMemberEntity>;
};

export type MaagadOffer = {
  __typename?: 'MaagadOffer';
  below_min_mode?: Maybe<Enum_Maagadoffer_Below_Min_Mode>;
  cancellation_terms?: Maybe<Scalars['String']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  currency?: Maybe<MatbeaEntityResponse>;
  cycle_terms?: Maybe<Scalars['JSON']['output']>;
  description?: Maybe<Scalars['String']['output']>;
  maagad?: Maybe<MaagadEntityResponse>;
  matanot?: Maybe<MatanotEntityResponse>;
  max_participants?: Maybe<Scalars['Int']['output']>;
  min_participants?: Maybe<Scalars['Int']['output']>;
  options?: Maybe<Scalars['JSON']['output']>;
  price_announced?: Maybe<Scalars['Float']['output']>;
  price_current?: Maybe<Scalars['Float']['output']>;
  price_envelope?: Maybe<Scalars['Float']['output']>;
  price_lock_at?: Maybe<Scalars['DateTime']['output']>;
  price_notice_until?: Maybe<Scalars['DateTime']['output']>;
  price_tiers?: Maybe<Scalars['JSON']['output']>;
  proposer_project?: Maybe<ProjectEntityResponse>;
  proposer_user?: Maybe<UsersPermissionsUserEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  recurrence?: Maybe<Enum_Maagadoffer_Recurrence>;
  sign_deadline?: Maybe<Scalars['DateTime']['output']>;
  signed_count?: Maybe<Scalars['Int']['output']>;
  signed_members?: Maybe<MaagadMemberRelationResponseCollection>;
  status_offer?: Maybe<Enum_Maagadoffer_Status_Offer>;
  title?: Maybe<Scalars['String']['output']>;
  unit_price?: Maybe<Scalars['Float']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};


export type MaagadOfferSigned_MembersArgs = {
  filters?: InputMaybe<MaagadMemberFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type MaagadOfferEntity = {
  __typename?: 'MaagadOfferEntity';
  attributes?: Maybe<MaagadOffer>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type MaagadOfferEntityResponse = {
  __typename?: 'MaagadOfferEntityResponse';
  data?: Maybe<MaagadOfferEntity>;
};

export type MaagadOfferEntityResponseCollection = {
  __typename?: 'MaagadOfferEntityResponseCollection';
  data: Array<MaagadOfferEntity>;
  meta: ResponseCollectionMeta;
};

export type MaagadOfferFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<MaagadOfferFiltersInput>>>;
  below_min_mode?: InputMaybe<StringFilterInput>;
  cancellation_terms?: InputMaybe<StringFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  currency?: InputMaybe<MatbeaFiltersInput>;
  cycle_terms?: InputMaybe<JsonFilterInput>;
  description?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  maagad?: InputMaybe<MaagadFiltersInput>;
  matanot?: InputMaybe<MatanotFiltersInput>;
  max_participants?: InputMaybe<IntFilterInput>;
  min_participants?: InputMaybe<IntFilterInput>;
  not?: InputMaybe<MaagadOfferFiltersInput>;
  options?: InputMaybe<JsonFilterInput>;
  or?: InputMaybe<Array<InputMaybe<MaagadOfferFiltersInput>>>;
  price_announced?: InputMaybe<FloatFilterInput>;
  price_current?: InputMaybe<FloatFilterInput>;
  price_envelope?: InputMaybe<FloatFilterInput>;
  price_lock_at?: InputMaybe<DateTimeFilterInput>;
  price_notice_until?: InputMaybe<DateTimeFilterInput>;
  price_tiers?: InputMaybe<JsonFilterInput>;
  proposer_project?: InputMaybe<ProjectFiltersInput>;
  proposer_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  recurrence?: InputMaybe<StringFilterInput>;
  sign_deadline?: InputMaybe<DateTimeFilterInput>;
  signed_count?: InputMaybe<IntFilterInput>;
  signed_members?: InputMaybe<MaagadMemberFiltersInput>;
  status_offer?: InputMaybe<StringFilterInput>;
  title?: InputMaybe<StringFilterInput>;
  unit_price?: InputMaybe<FloatFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type MaagadOfferInput = {
  below_min_mode?: InputMaybe<Enum_Maagadoffer_Below_Min_Mode>;
  cancellation_terms?: InputMaybe<Scalars['String']['input']>;
  currency?: InputMaybe<Scalars['ID']['input']>;
  cycle_terms?: InputMaybe<Scalars['JSON']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  maagad?: InputMaybe<Scalars['ID']['input']>;
  matanot?: InputMaybe<Scalars['ID']['input']>;
  max_participants?: InputMaybe<Scalars['Int']['input']>;
  min_participants?: InputMaybe<Scalars['Int']['input']>;
  options?: InputMaybe<Scalars['JSON']['input']>;
  price_announced?: InputMaybe<Scalars['Float']['input']>;
  price_current?: InputMaybe<Scalars['Float']['input']>;
  price_envelope?: InputMaybe<Scalars['Float']['input']>;
  price_lock_at?: InputMaybe<Scalars['DateTime']['input']>;
  price_notice_until?: InputMaybe<Scalars['DateTime']['input']>;
  price_tiers?: InputMaybe<Scalars['JSON']['input']>;
  proposer_project?: InputMaybe<Scalars['ID']['input']>;
  proposer_user?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  recurrence?: InputMaybe<Enum_Maagadoffer_Recurrence>;
  sign_deadline?: InputMaybe<Scalars['DateTime']['input']>;
  signed_count?: InputMaybe<Scalars['Int']['input']>;
  signed_members?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  status_offer?: InputMaybe<Enum_Maagadoffer_Status_Offer>;
  title?: InputMaybe<Scalars['String']['input']>;
  unit_price?: InputMaybe<Scalars['Float']['input']>;
};

export type MaagadOfferRelationResponseCollection = {
  __typename?: 'MaagadOfferRelationResponseCollection';
  data: Array<MaagadOfferEntity>;
};

export type Maap = {
  __typename?: 'Maap';
  archived: Scalars['Boolean']['output'];
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  cycleEnd?: Maybe<Scalars['DateTime']['output']>;
  cycleIndex?: Maybe<Scalars['Int']['output']>;
  cycleStart?: Maybe<Scalars['DateTime']['output']>;
  forum?: Maybe<ForumEntityResponse>;
  isAcceptanceMaap?: Maybe<Scalars['Boolean']['output']>;
  isSelfProposal?: Maybe<Scalars['Boolean']['output']>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<MaapRelationResponseCollection>;
  mashabetahalich?: Maybe<MashabetahalichEntityResponse>;
  name?: Maybe<Scalars['String']['output']>;
  negos?: Maybe<NegoRelationResponseCollection>;
  open_mashaabim?: Maybe<OpenMashaabimEntityResponse>;
  partofs?: Maybe<PartofRelationResponseCollection>;
  pmash?: Maybe<PmashEntityResponse>;
  project?: Maybe<ProjectEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  quantityDelivered?: Maybe<Scalars['Float']['output']>;
  rikmash?: Maybe<RikmashEntityResponse>;
  sheirut_fulfillments?: Maybe<SheirutFulfillmentRelationResponseCollection>;
  sp?: Maybe<SpEntityResponse>;
  timegrama?: Maybe<TimegramaEntityResponse>;
  unit?: Maybe<Enum_Maap_Unit>;
  unitPrice?: Maybe<Scalars['Float']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  vots?: Maybe<Array<Maybe<ComponentProjectsVots>>>;
};


export type MaapLocalizationsArgs = {
  filters?: InputMaybe<MaapFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MaapNegosArgs = {
  filters?: InputMaybe<NegoFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MaapPartofsArgs = {
  filters?: InputMaybe<PartofFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MaapSheirut_FulfillmentsArgs = {
  filters?: InputMaybe<SheirutFulfillmentFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MaapVotsArgs = {
  filters?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type MaapEntity = {
  __typename?: 'MaapEntity';
  attributes?: Maybe<Maap>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type MaapEntityResponse = {
  __typename?: 'MaapEntityResponse';
  data?: Maybe<MaapEntity>;
};

export type MaapEntityResponseCollection = {
  __typename?: 'MaapEntityResponseCollection';
  data: Array<MaapEntity>;
  meta: ResponseCollectionMeta;
};

export type MaapFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<MaapFiltersInput>>>;
  archived?: InputMaybe<BooleanFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  cycleEnd?: InputMaybe<DateTimeFilterInput>;
  cycleIndex?: InputMaybe<IntFilterInput>;
  cycleStart?: InputMaybe<DateTimeFilterInput>;
  forum?: InputMaybe<ForumFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  isAcceptanceMaap?: InputMaybe<BooleanFilterInput>;
  isSelfProposal?: InputMaybe<BooleanFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<MaapFiltersInput>;
  mashabetahalich?: InputMaybe<MashabetahalichFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  negos?: InputMaybe<NegoFiltersInput>;
  not?: InputMaybe<MaapFiltersInput>;
  open_mashaabim?: InputMaybe<OpenMashaabimFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<MaapFiltersInput>>>;
  partofs?: InputMaybe<PartofFiltersInput>;
  pmash?: InputMaybe<PmashFiltersInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  quantityDelivered?: InputMaybe<FloatFilterInput>;
  rikmash?: InputMaybe<RikmashFiltersInput>;
  sheirut_fulfillments?: InputMaybe<SheirutFulfillmentFiltersInput>;
  sp?: InputMaybe<SpFiltersInput>;
  timegrama?: InputMaybe<TimegramaFiltersInput>;
  unit?: InputMaybe<StringFilterInput>;
  unitPrice?: InputMaybe<FloatFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  vots?: InputMaybe<ComponentProjectsVotsFiltersInput>;
};

export type MaapInput = {
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  cycleEnd?: InputMaybe<Scalars['DateTime']['input']>;
  cycleIndex?: InputMaybe<Scalars['Int']['input']>;
  cycleStart?: InputMaybe<Scalars['DateTime']['input']>;
  forum?: InputMaybe<Scalars['ID']['input']>;
  isAcceptanceMaap?: InputMaybe<Scalars['Boolean']['input']>;
  isSelfProposal?: InputMaybe<Scalars['Boolean']['input']>;
  mashabetahalich?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  negos?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  open_mashaabim?: InputMaybe<Scalars['ID']['input']>;
  partofs?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pmash?: InputMaybe<Scalars['ID']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  quantityDelivered?: InputMaybe<Scalars['Float']['input']>;
  rikmash?: InputMaybe<Scalars['ID']['input']>;
  sheirut_fulfillments?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sp?: InputMaybe<Scalars['ID']['input']>;
  timegrama?: InputMaybe<Scalars['ID']['input']>;
  unit?: InputMaybe<Enum_Maap_Unit>;
  unitPrice?: InputMaybe<Scalars['Float']['input']>;
  vots?: InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>;
};

export type MaapRelationResponseCollection = {
  __typename?: 'MaapRelationResponseCollection';
  data: Array<MaapEntity>;
};

export type Machshir = {
  __typename?: 'Machshir';
  archived?: Maybe<Scalars['Boolean']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  jsoni?: Maybe<Scalars['JSON']['output']>;
  projects?: Maybe<ProjectRelationResponseCollection>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
};


export type MachshirProjectsArgs = {
  filters?: InputMaybe<ProjectFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type MachshirEntity = {
  __typename?: 'MachshirEntity';
  attributes?: Maybe<Machshir>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type MachshirEntityResponse = {
  __typename?: 'MachshirEntityResponse';
  data?: Maybe<MachshirEntity>;
};

export type MachshirEntityResponseCollection = {
  __typename?: 'MachshirEntityResponseCollection';
  data: Array<MachshirEntity>;
  meta: ResponseCollectionMeta;
};

export type MachshirFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<MachshirFiltersInput>>>;
  archived?: InputMaybe<BooleanFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  jsoni?: InputMaybe<JsonFilterInput>;
  not?: InputMaybe<MachshirFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<MachshirFiltersInput>>>;
  projects?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type MachshirInput = {
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  jsoni?: InputMaybe<Scalars['JSON']['input']>;
  projects?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
};

export type MachshirRelationResponseCollection = {
  __typename?: 'MachshirRelationResponseCollection';
  data: Array<MachshirEntity>;
};

export type Mashaabim = {
  __typename?: 'Mashaabim';
  bakashas?: Maybe<BakashaRelationResponseCollection>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  descrip?: Maybe<Scalars['String']['output']>;
  kindOf?: Maybe<Enum_Mashaabim_Kindof>;
  linkto?: Maybe<Scalars['String']['output']>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<MashaabimRelationResponseCollection>;
  mashabetahaliches?: Maybe<MashabetahalichRelationResponseCollection>;
  matanots?: Maybe<MatanotRelationResponseCollection>;
  name: Scalars['String']['output'];
  negos?: Maybe<NegoRelationResponseCollection>;
  open_mashaabims?: Maybe<OpenMashaabimRelationResponseCollection>;
  pmashes?: Maybe<PmashRelationResponseCollection>;
  price?: Maybe<Scalars['Float']['output']>;
  projects?: Maybe<ProjectRelationResponseCollection>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  ratsons?: Maybe<RatsonRelationResponseCollection>;
  sps?: Maybe<SpRelationResponseCollection>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_users?: Maybe<UsersPermissionsUserRelationResponseCollection>;
};


export type MashaabimBakashasArgs = {
  filters?: InputMaybe<BakashaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MashaabimLocalizationsArgs = {
  filters?: InputMaybe<MashaabimFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MashaabimMashabetahalichesArgs = {
  filters?: InputMaybe<MashabetahalichFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MashaabimMatanotsArgs = {
  filters?: InputMaybe<MatanotFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MashaabimNegosArgs = {
  filters?: InputMaybe<NegoFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MashaabimOpen_MashaabimsArgs = {
  filters?: InputMaybe<OpenMashaabimFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MashaabimPmashesArgs = {
  filters?: InputMaybe<PmashFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MashaabimProjectsArgs = {
  filters?: InputMaybe<ProjectFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MashaabimRatsonsArgs = {
  filters?: InputMaybe<RatsonFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MashaabimSpsArgs = {
  filters?: InputMaybe<SpFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MashaabimUsers_Permissions_UsersArgs = {
  filters?: InputMaybe<UsersPermissionsUserFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type MashaabimEntity = {
  __typename?: 'MashaabimEntity';
  attributes?: Maybe<Mashaabim>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type MashaabimEntityResponse = {
  __typename?: 'MashaabimEntityResponse';
  data?: Maybe<MashaabimEntity>;
};

export type MashaabimEntityResponseCollection = {
  __typename?: 'MashaabimEntityResponseCollection';
  data: Array<MashaabimEntity>;
  meta: ResponseCollectionMeta;
};

export type MashaabimFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<MashaabimFiltersInput>>>;
  bakashas?: InputMaybe<BakashaFiltersInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  descrip?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  kindOf?: InputMaybe<StringFilterInput>;
  linkto?: InputMaybe<StringFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<MashaabimFiltersInput>;
  mashabetahaliches?: InputMaybe<MashabetahalichFiltersInput>;
  matanots?: InputMaybe<MatanotFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  negos?: InputMaybe<NegoFiltersInput>;
  not?: InputMaybe<MashaabimFiltersInput>;
  open_mashaabims?: InputMaybe<OpenMashaabimFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<MashaabimFiltersInput>>>;
  pmashes?: InputMaybe<PmashFiltersInput>;
  price?: InputMaybe<FloatFilterInput>;
  projects?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  ratsons?: InputMaybe<RatsonFiltersInput>;
  sps?: InputMaybe<SpFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_users?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type MashaabimInput = {
  bakashas?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  descrip?: InputMaybe<Scalars['String']['input']>;
  kindOf?: InputMaybe<Enum_Mashaabim_Kindof>;
  linkto?: InputMaybe<Scalars['String']['input']>;
  mashabetahaliches?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  matanots?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  name?: InputMaybe<Scalars['String']['input']>;
  negos?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  open_mashaabims?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pmashes?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  price?: InputMaybe<Scalars['Float']['input']>;
  projects?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  ratsons?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sps?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  users_permissions_users?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type MashaabimRelationResponseCollection = {
  __typename?: 'MashaabimRelationResponseCollection';
  data: Array<MashaabimEntity>;
};

export type Mashabetahalich = {
  __typename?: 'Mashabetahalich';
  accounting?: Maybe<Enum_Mashabetahalich_Accounting>;
  allowOverdelivery?: Maybe<Scalars['Boolean']['output']>;
  archiveEffectiveFrom?: Maybe<Scalars['DateTime']['output']>;
  archive_decisions?: Maybe<DecisionRelationResponseCollection>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  currency?: Maybe<MatbeaEntityResponse>;
  cycleSize?: Maybe<Scalars['Int']['output']>;
  descrip?: Maybe<Scalars['String']['output']>;
  dormancyDays?: Maybe<Scalars['Int']['output']>;
  end?: Maybe<Scalars['DateTime']['output']>;
  entryCurrency?: Maybe<Scalars['String']['output']>;
  entryRate?: Maybe<Scalars['Float']['output']>;
  finnished?: Maybe<Scalars['Boolean']['output']>;
  forappruval?: Maybe<Scalars['Boolean']['output']>;
  forums?: Maybe<ForumRelationResponseCollection>;
  hoursassigned?: Maybe<Scalars['Float']['output']>;
  howmanyhoursalready?: Maybe<Scalars['Float']['output']>;
  isMust?: Maybe<Scalars['Boolean']['output']>;
  isStipend?: Maybe<Scalars['Boolean']['output']>;
  isYesod?: Maybe<Scalars['Boolean']['output']>;
  kindOf?: Maybe<Enum_Mashabetahalich_Kindof>;
  lifecycle?: Maybe<Enum_Mashabetahalich_Lifecycle>;
  lowStockAt?: Maybe<Scalars['Float']['output']>;
  maaps?: Maybe<MaapRelationResponseCollection>;
  mashaabim?: Maybe<MashaabimEntityResponse>;
  matanot_recipe_resources?: Maybe<MatanotRecipeResourceRelationResponseCollection>;
  name?: Maybe<Scalars['String']['output']>;
  owner_project?: Maybe<ProjectEntityResponse>;
  partofs?: Maybe<PartofRelationResponseCollection>;
  perhour?: Maybe<Scalars['Float']['output']>;
  pmash?: Maybe<PmashEntityResponse>;
  pricePerUnit?: Maybe<Scalars['Float']['output']>;
  project?: Maybe<ProjectEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  quantityAssigned?: Maybe<Scalars['Float']['output']>;
  quantityConsumed?: Maybe<Scalars['Float']['output']>;
  quantityDelivered?: Maybe<Scalars['Float']['output']>;
  recurring?: Maybe<Scalars['Boolean']['output']>;
  reservedQuantity?: Maybe<Scalars['Float']['output']>;
  rikmash?: Maybe<RikmashEntityResponse>;
  start?: Maybe<Scalars['DateTime']['output']>;
  status_mashab?: Maybe<Enum_Mashabetahalich_Status_Mashab>;
  stipend_pledge?: Maybe<StipendPledgeEntityResponse>;
  summarizeOnClose?: Maybe<Scalars['Boolean']['output']>;
  timegrama?: Maybe<TimegramaEntityResponse>;
  timers?: Maybe<TimerRelationResponseCollection>;
  unit?: Maybe<Enum_Mashabetahalich_Unit>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
};


export type MashabetahalichArchive_DecisionsArgs = {
  filters?: InputMaybe<DecisionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MashabetahalichForumsArgs = {
  filters?: InputMaybe<ForumFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MashabetahalichMaapsArgs = {
  filters?: InputMaybe<MaapFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MashabetahalichMatanot_Recipe_ResourcesArgs = {
  filters?: InputMaybe<MatanotRecipeResourceFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MashabetahalichPartofsArgs = {
  filters?: InputMaybe<PartofFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MashabetahalichTimersArgs = {
  filters?: InputMaybe<TimerFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type MashabetahalichEntity = {
  __typename?: 'MashabetahalichEntity';
  attributes?: Maybe<Mashabetahalich>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type MashabetahalichEntityResponse = {
  __typename?: 'MashabetahalichEntityResponse';
  data?: Maybe<MashabetahalichEntity>;
};

export type MashabetahalichEntityResponseCollection = {
  __typename?: 'MashabetahalichEntityResponseCollection';
  data: Array<MashabetahalichEntity>;
  meta: ResponseCollectionMeta;
};

export type MashabetahalichFiltersInput = {
  accounting?: InputMaybe<StringFilterInput>;
  allowOverdelivery?: InputMaybe<BooleanFilterInput>;
  and?: InputMaybe<Array<InputMaybe<MashabetahalichFiltersInput>>>;
  archiveEffectiveFrom?: InputMaybe<DateTimeFilterInput>;
  archive_decisions?: InputMaybe<DecisionFiltersInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  currency?: InputMaybe<MatbeaFiltersInput>;
  cycleSize?: InputMaybe<IntFilterInput>;
  descrip?: InputMaybe<StringFilterInput>;
  dormancyDays?: InputMaybe<IntFilterInput>;
  end?: InputMaybe<DateTimeFilterInput>;
  entryCurrency?: InputMaybe<StringFilterInput>;
  entryRate?: InputMaybe<FloatFilterInput>;
  finnished?: InputMaybe<BooleanFilterInput>;
  forappruval?: InputMaybe<BooleanFilterInput>;
  forums?: InputMaybe<ForumFiltersInput>;
  hoursassigned?: InputMaybe<FloatFilterInput>;
  howmanyhoursalready?: InputMaybe<FloatFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  isMust?: InputMaybe<BooleanFilterInput>;
  isStipend?: InputMaybe<BooleanFilterInput>;
  isYesod?: InputMaybe<BooleanFilterInput>;
  kindOf?: InputMaybe<StringFilterInput>;
  lifecycle?: InputMaybe<StringFilterInput>;
  lowStockAt?: InputMaybe<FloatFilterInput>;
  maaps?: InputMaybe<MaapFiltersInput>;
  mashaabim?: InputMaybe<MashaabimFiltersInput>;
  matanot_recipe_resources?: InputMaybe<MatanotRecipeResourceFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<MashabetahalichFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<MashabetahalichFiltersInput>>>;
  owner_project?: InputMaybe<ProjectFiltersInput>;
  partofs?: InputMaybe<PartofFiltersInput>;
  perhour?: InputMaybe<FloatFilterInput>;
  pmash?: InputMaybe<PmashFiltersInput>;
  pricePerUnit?: InputMaybe<FloatFilterInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  quantityAssigned?: InputMaybe<FloatFilterInput>;
  quantityConsumed?: InputMaybe<FloatFilterInput>;
  quantityDelivered?: InputMaybe<FloatFilterInput>;
  recurring?: InputMaybe<BooleanFilterInput>;
  reservedQuantity?: InputMaybe<FloatFilterInput>;
  rikmash?: InputMaybe<RikmashFiltersInput>;
  start?: InputMaybe<DateTimeFilterInput>;
  status_mashab?: InputMaybe<StringFilterInput>;
  stipend_pledge?: InputMaybe<StipendPledgeFiltersInput>;
  summarizeOnClose?: InputMaybe<BooleanFilterInput>;
  timegrama?: InputMaybe<TimegramaFiltersInput>;
  timers?: InputMaybe<TimerFiltersInput>;
  unit?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type MashabetahalichInput = {
  accounting?: InputMaybe<Enum_Mashabetahalich_Accounting>;
  allowOverdelivery?: InputMaybe<Scalars['Boolean']['input']>;
  archiveEffectiveFrom?: InputMaybe<Scalars['DateTime']['input']>;
  archive_decisions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  currency?: InputMaybe<Scalars['ID']['input']>;
  cycleSize?: InputMaybe<Scalars['Int']['input']>;
  descrip?: InputMaybe<Scalars['String']['input']>;
  dormancyDays?: InputMaybe<Scalars['Int']['input']>;
  end?: InputMaybe<Scalars['DateTime']['input']>;
  entryCurrency?: InputMaybe<Scalars['String']['input']>;
  entryRate?: InputMaybe<Scalars['Float']['input']>;
  finnished?: InputMaybe<Scalars['Boolean']['input']>;
  forappruval?: InputMaybe<Scalars['Boolean']['input']>;
  forums?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  hoursassigned?: InputMaybe<Scalars['Float']['input']>;
  howmanyhoursalready?: InputMaybe<Scalars['Float']['input']>;
  isMust?: InputMaybe<Scalars['Boolean']['input']>;
  isStipend?: InputMaybe<Scalars['Boolean']['input']>;
  isYesod?: InputMaybe<Scalars['Boolean']['input']>;
  kindOf?: InputMaybe<Enum_Mashabetahalich_Kindof>;
  lifecycle?: InputMaybe<Enum_Mashabetahalich_Lifecycle>;
  lowStockAt?: InputMaybe<Scalars['Float']['input']>;
  maaps?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  mashaabim?: InputMaybe<Scalars['ID']['input']>;
  matanot_recipe_resources?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  name?: InputMaybe<Scalars['String']['input']>;
  owner_project?: InputMaybe<Scalars['ID']['input']>;
  partofs?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  perhour?: InputMaybe<Scalars['Float']['input']>;
  pmash?: InputMaybe<Scalars['ID']['input']>;
  pricePerUnit?: InputMaybe<Scalars['Float']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  quantityAssigned?: InputMaybe<Scalars['Float']['input']>;
  quantityConsumed?: InputMaybe<Scalars['Float']['input']>;
  quantityDelivered?: InputMaybe<Scalars['Float']['input']>;
  recurring?: InputMaybe<Scalars['Boolean']['input']>;
  reservedQuantity?: InputMaybe<Scalars['Float']['input']>;
  rikmash?: InputMaybe<Scalars['ID']['input']>;
  start?: InputMaybe<Scalars['DateTime']['input']>;
  status_mashab?: InputMaybe<Enum_Mashabetahalich_Status_Mashab>;
  stipend_pledge?: InputMaybe<Scalars['ID']['input']>;
  summarizeOnClose?: InputMaybe<Scalars['Boolean']['input']>;
  timegrama?: InputMaybe<Scalars['ID']['input']>;
  timers?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  unit?: InputMaybe<Enum_Mashabetahalich_Unit>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
};

export type MashabetahalichRelationResponseCollection = {
  __typename?: 'MashabetahalichRelationResponseCollection';
  data: Array<MashabetahalichEntity>;
};

export type Matanot = {
  __typename?: 'Matanot';
  appruved?: Maybe<Scalars['Boolean']['output']>;
  archiveEffectiveFrom?: Maybe<Scalars['DateTime']['output']>;
  archive_decisions?: Maybe<DecisionRelationResponseCollection>;
  archived?: Maybe<Scalars['Boolean']['output']>;
  attributes?: Maybe<Scalars['JSON']['output']>;
  bakashas?: Maybe<BakashaRelationResponseCollection>;
  categories?: Maybe<CategoryRelationResponseCollection>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  currency?: Maybe<MatbeaEntityResponse>;
  decision?: Maybe<DecisionEntityResponse>;
  deliveryOptions?: Maybe<Scalars['JSON']['output']>;
  desc?: Maybe<Scalars['String']['output']>;
  discoveryKeywords?: Maybe<Scalars['String']['output']>;
  entryCurrency?: Maybe<Scalars['String']['output']>;
  entryRate?: Maybe<Scalars['Float']['output']>;
  estimatedPrice?: Maybe<Scalars['Float']['output']>;
  externalKey?: Maybe<Scalars['String']['output']>;
  finnishDate?: Maybe<Scalars['DateTime']['output']>;
  fixPrice?: Maybe<Scalars['Boolean']['output']>;
  hasVariants?: Maybe<Scalars['Boolean']['output']>;
  hideFromDiscovery?: Maybe<Scalars['Boolean']['output']>;
  kindOf?: Maybe<Enum_Matanot_Kindof>;
  lat?: Maybe<Scalars['Float']['output']>;
  leadTimeHours?: Maybe<Scalars['Int']['output']>;
  lifecycle?: Maybe<Enum_Matanot_Lifecycle>;
  lng?: Maybe<Scalars['Float']['output']>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<MatanotRelationResponseCollection>;
  location?: Maybe<ComponentNewLocation>;
  lowStockAt?: Maybe<Scalars['Float']['output']>;
  marginPct?: Maybe<Scalars['Float']['output']>;
  mashaabims?: Maybe<MashaabimRelationResponseCollection>;
  matanot_recipe_missions?: Maybe<MatanotRecipeMissionRelationResponseCollection>;
  matanot_recipe_resources?: Maybe<MatanotRecipeResourceRelationResponseCollection>;
  matanotpend?: Maybe<MatanotpendEntityResponse>;
  maxOrder?: Maybe<Scalars['Float']['output']>;
  maxsaleyearone?: Maybe<Scalars['Float']['output']>;
  maxsaleyearsec?: Maybe<Scalars['Float']['output']>;
  minOrder?: Maybe<Scalars['Float']['output']>;
  minsaleyearone?: Maybe<Scalars['Float']['output']>;
  minsaleyearsec?: Maybe<Scalars['Float']['output']>;
  missions?: Maybe<MissionRelationResponseCollection>;
  name?: Maybe<Scalars['String']['output']>;
  negos?: Maybe<NegoRelationResponseCollection>;
  oneForeProject?: Maybe<Scalars['Boolean']['output']>;
  options?: Maybe<ProductOptionRelationResponseCollection>;
  origin?: Maybe<Enum_Matanot_Origin>;
  owner_user?: Maybe<UsersPermissionsUserEntityResponse>;
  partofs?: Maybe<PartofRelationResponseCollection>;
  pic?: Maybe<UploadFileEntityResponse>;
  pics?: Maybe<UploadFileRelationResponseCollection>;
  price?: Maybe<Scalars['Float']['output']>;
  priceMax?: Maybe<Scalars['Float']['output']>;
  priceMin?: Maybe<Scalars['Float']['output']>;
  pricingMode?: Maybe<Enum_Matanot_Pricingmode>;
  process?: Maybe<PartofEntityResponse>;
  projectcreates?: Maybe<ProjectRelationResponseCollection>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  quant?: Maybe<Scalars['Float']['output']>;
  radius?: Maybe<Scalars['Long']['output']>;
  ratson?: Maybe<RatsonEntityResponse>;
  ratson_proposals?: Maybe<RatsonProposalRelationResponseCollection>;
  ratsons?: Maybe<RatsonRelationResponseCollection>;
  sale?: Maybe<SaleRelationResponseCollection>;
  sales?: Maybe<Scalars['Float']['output']>;
  sheirut_fulfillments?: Maybe<SheirutFulfillmentRelationResponseCollection>;
  sheirutpends?: Maybe<SheirutpendRelationResponseCollection>;
  sheiruts?: Maybe<SheirutRelationResponseCollection>;
  shopNote?: Maybe<Scalars['String']['output']>;
  source_proposals?: Maybe<RatsonRelationResponseCollection>;
  sp?: Maybe<SpEntityResponse>;
  startDate?: Maybe<Scalars['DateTime']['output']>;
  status_of_voting?: Maybe<Enum_Matanot_Status_Of_Voting>;
  stockTotal?: Maybe<Scalars['Float']['output']>;
  stockUnlimited?: Maybe<Scalars['Boolean']['output']>;
  timegrama?: Maybe<TimegramaEntityResponse>;
  unit?: Maybe<Scalars['String']['output']>;
  unlimited?: Maybe<Scalars['Boolean']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  variantAxes?: Maybe<Scalars['JSON']['output']>;
  variants?: Maybe<ProductVariantRelationResponseCollection>;
};


export type MatanotArchive_DecisionsArgs = {
  filters?: InputMaybe<DecisionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MatanotBakashasArgs = {
  filters?: InputMaybe<BakashaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MatanotCategoriesArgs = {
  filters?: InputMaybe<CategoryFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MatanotLocalizationsArgs = {
  filters?: InputMaybe<MatanotFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MatanotMashaabimsArgs = {
  filters?: InputMaybe<MashaabimFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MatanotMatanot_Recipe_MissionsArgs = {
  filters?: InputMaybe<MatanotRecipeMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MatanotMatanot_Recipe_ResourcesArgs = {
  filters?: InputMaybe<MatanotRecipeResourceFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MatanotMissionsArgs = {
  filters?: InputMaybe<MissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MatanotNegosArgs = {
  filters?: InputMaybe<NegoFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MatanotOptionsArgs = {
  filters?: InputMaybe<ProductOptionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MatanotPartofsArgs = {
  filters?: InputMaybe<PartofFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MatanotPicsArgs = {
  filters?: InputMaybe<UploadFileFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MatanotProjectcreatesArgs = {
  filters?: InputMaybe<ProjectFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MatanotRatson_ProposalsArgs = {
  filters?: InputMaybe<RatsonProposalFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MatanotRatsonsArgs = {
  filters?: InputMaybe<RatsonFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MatanotSaleArgs = {
  filters?: InputMaybe<SaleFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MatanotSheirut_FulfillmentsArgs = {
  filters?: InputMaybe<SheirutFulfillmentFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MatanotSheirutpendsArgs = {
  filters?: InputMaybe<SheirutpendFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MatanotSheirutsArgs = {
  filters?: InputMaybe<SheirutFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MatanotSource_ProposalsArgs = {
  filters?: InputMaybe<RatsonFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MatanotVariantsArgs = {
  filters?: InputMaybe<ProductVariantFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type MatanotEntity = {
  __typename?: 'MatanotEntity';
  attributes?: Maybe<Matanot>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type MatanotEntityResponse = {
  __typename?: 'MatanotEntityResponse';
  data?: Maybe<MatanotEntity>;
};

export type MatanotEntityResponseCollection = {
  __typename?: 'MatanotEntityResponseCollection';
  data: Array<MatanotEntity>;
  meta: ResponseCollectionMeta;
};

export type MatanotFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<MatanotFiltersInput>>>;
  appruved?: InputMaybe<BooleanFilterInput>;
  archiveEffectiveFrom?: InputMaybe<DateTimeFilterInput>;
  archive_decisions?: InputMaybe<DecisionFiltersInput>;
  archived?: InputMaybe<BooleanFilterInput>;
  attributes?: InputMaybe<JsonFilterInput>;
  bakashas?: InputMaybe<BakashaFiltersInput>;
  categories?: InputMaybe<CategoryFiltersInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  currency?: InputMaybe<MatbeaFiltersInput>;
  decision?: InputMaybe<DecisionFiltersInput>;
  deliveryOptions?: InputMaybe<JsonFilterInput>;
  desc?: InputMaybe<StringFilterInput>;
  discoveryKeywords?: InputMaybe<StringFilterInput>;
  entryCurrency?: InputMaybe<StringFilterInput>;
  entryRate?: InputMaybe<FloatFilterInput>;
  estimatedPrice?: InputMaybe<FloatFilterInput>;
  externalKey?: InputMaybe<StringFilterInput>;
  finnishDate?: InputMaybe<DateTimeFilterInput>;
  fixPrice?: InputMaybe<BooleanFilterInput>;
  hasVariants?: InputMaybe<BooleanFilterInput>;
  hideFromDiscovery?: InputMaybe<BooleanFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  kindOf?: InputMaybe<StringFilterInput>;
  lat?: InputMaybe<FloatFilterInput>;
  leadTimeHours?: InputMaybe<IntFilterInput>;
  lifecycle?: InputMaybe<StringFilterInput>;
  lng?: InputMaybe<FloatFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<MatanotFiltersInput>;
  location?: InputMaybe<ComponentNewLocationFiltersInput>;
  lowStockAt?: InputMaybe<FloatFilterInput>;
  marginPct?: InputMaybe<FloatFilterInput>;
  mashaabims?: InputMaybe<MashaabimFiltersInput>;
  matanot_recipe_missions?: InputMaybe<MatanotRecipeMissionFiltersInput>;
  matanot_recipe_resources?: InputMaybe<MatanotRecipeResourceFiltersInput>;
  matanotpend?: InputMaybe<MatanotpendFiltersInput>;
  maxOrder?: InputMaybe<FloatFilterInput>;
  maxsaleyearone?: InputMaybe<FloatFilterInput>;
  maxsaleyearsec?: InputMaybe<FloatFilterInput>;
  minOrder?: InputMaybe<FloatFilterInput>;
  minsaleyearone?: InputMaybe<FloatFilterInput>;
  minsaleyearsec?: InputMaybe<FloatFilterInput>;
  missions?: InputMaybe<MissionFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  negos?: InputMaybe<NegoFiltersInput>;
  not?: InputMaybe<MatanotFiltersInput>;
  oneForeProject?: InputMaybe<BooleanFilterInput>;
  options?: InputMaybe<ProductOptionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<MatanotFiltersInput>>>;
  origin?: InputMaybe<StringFilterInput>;
  owner_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
  partofs?: InputMaybe<PartofFiltersInput>;
  price?: InputMaybe<FloatFilterInput>;
  priceMax?: InputMaybe<FloatFilterInput>;
  priceMin?: InputMaybe<FloatFilterInput>;
  pricingMode?: InputMaybe<StringFilterInput>;
  process?: InputMaybe<PartofFiltersInput>;
  projectcreates?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  quant?: InputMaybe<FloatFilterInput>;
  radius?: InputMaybe<LongFilterInput>;
  ratson?: InputMaybe<RatsonFiltersInput>;
  ratson_proposals?: InputMaybe<RatsonProposalFiltersInput>;
  ratsons?: InputMaybe<RatsonFiltersInput>;
  sale?: InputMaybe<SaleFiltersInput>;
  sales?: InputMaybe<FloatFilterInput>;
  sheirut_fulfillments?: InputMaybe<SheirutFulfillmentFiltersInput>;
  sheirutpends?: InputMaybe<SheirutpendFiltersInput>;
  sheiruts?: InputMaybe<SheirutFiltersInput>;
  shopNote?: InputMaybe<StringFilterInput>;
  source_proposals?: InputMaybe<RatsonFiltersInput>;
  sp?: InputMaybe<SpFiltersInput>;
  startDate?: InputMaybe<DateTimeFilterInput>;
  status_of_voting?: InputMaybe<StringFilterInput>;
  stockTotal?: InputMaybe<FloatFilterInput>;
  stockUnlimited?: InputMaybe<BooleanFilterInput>;
  timegrama?: InputMaybe<TimegramaFiltersInput>;
  unit?: InputMaybe<StringFilterInput>;
  unlimited?: InputMaybe<BooleanFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  variantAxes?: InputMaybe<JsonFilterInput>;
  variants?: InputMaybe<ProductVariantFiltersInput>;
};

export type MatanotInput = {
  appruved?: InputMaybe<Scalars['Boolean']['input']>;
  archiveEffectiveFrom?: InputMaybe<Scalars['DateTime']['input']>;
  archive_decisions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  attributes?: InputMaybe<Scalars['JSON']['input']>;
  bakashas?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  categories?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  currency?: InputMaybe<Scalars['ID']['input']>;
  decision?: InputMaybe<Scalars['ID']['input']>;
  deliveryOptions?: InputMaybe<Scalars['JSON']['input']>;
  desc?: InputMaybe<Scalars['String']['input']>;
  discoveryKeywords?: InputMaybe<Scalars['String']['input']>;
  entryCurrency?: InputMaybe<Scalars['String']['input']>;
  entryRate?: InputMaybe<Scalars['Float']['input']>;
  estimatedPrice?: InputMaybe<Scalars['Float']['input']>;
  externalKey?: InputMaybe<Scalars['String']['input']>;
  finnishDate?: InputMaybe<Scalars['DateTime']['input']>;
  fixPrice?: InputMaybe<Scalars['Boolean']['input']>;
  hasVariants?: InputMaybe<Scalars['Boolean']['input']>;
  hideFromDiscovery?: InputMaybe<Scalars['Boolean']['input']>;
  kindOf?: InputMaybe<Enum_Matanot_Kindof>;
  lat?: InputMaybe<Scalars['Float']['input']>;
  leadTimeHours?: InputMaybe<Scalars['Int']['input']>;
  lifecycle?: InputMaybe<Enum_Matanot_Lifecycle>;
  lng?: InputMaybe<Scalars['Float']['input']>;
  location?: InputMaybe<ComponentNewLocationInput>;
  lowStockAt?: InputMaybe<Scalars['Float']['input']>;
  marginPct?: InputMaybe<Scalars['Float']['input']>;
  mashaabims?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  matanot_recipe_missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  matanot_recipe_resources?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  matanotpend?: InputMaybe<Scalars['ID']['input']>;
  maxOrder?: InputMaybe<Scalars['Float']['input']>;
  maxsaleyearone?: InputMaybe<Scalars['Float']['input']>;
  maxsaleyearsec?: InputMaybe<Scalars['Float']['input']>;
  minOrder?: InputMaybe<Scalars['Float']['input']>;
  minsaleyearone?: InputMaybe<Scalars['Float']['input']>;
  minsaleyearsec?: InputMaybe<Scalars['Float']['input']>;
  missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  name?: InputMaybe<Scalars['String']['input']>;
  negos?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  oneForeProject?: InputMaybe<Scalars['Boolean']['input']>;
  options?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  origin?: InputMaybe<Enum_Matanot_Origin>;
  owner_user?: InputMaybe<Scalars['ID']['input']>;
  partofs?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pic?: InputMaybe<Scalars['ID']['input']>;
  pics?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  price?: InputMaybe<Scalars['Float']['input']>;
  priceMax?: InputMaybe<Scalars['Float']['input']>;
  priceMin?: InputMaybe<Scalars['Float']['input']>;
  pricingMode?: InputMaybe<Enum_Matanot_Pricingmode>;
  process?: InputMaybe<Scalars['ID']['input']>;
  projectcreates?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  quant?: InputMaybe<Scalars['Float']['input']>;
  radius?: InputMaybe<Scalars['Long']['input']>;
  ratson?: InputMaybe<Scalars['ID']['input']>;
  ratson_proposals?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  ratsons?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sale?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sales?: InputMaybe<Scalars['Float']['input']>;
  sheirut_fulfillments?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sheirutpends?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sheiruts?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  shopNote?: InputMaybe<Scalars['String']['input']>;
  source_proposals?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sp?: InputMaybe<Scalars['ID']['input']>;
  startDate?: InputMaybe<Scalars['DateTime']['input']>;
  status_of_voting?: InputMaybe<Enum_Matanot_Status_Of_Voting>;
  stockTotal?: InputMaybe<Scalars['Float']['input']>;
  stockUnlimited?: InputMaybe<Scalars['Boolean']['input']>;
  timegrama?: InputMaybe<Scalars['ID']['input']>;
  unit?: InputMaybe<Scalars['String']['input']>;
  unlimited?: InputMaybe<Scalars['Boolean']['input']>;
  variantAxes?: InputMaybe<Scalars['JSON']['input']>;
  variants?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type MatanotRecipeMission = {
  __typename?: 'MatanotRecipeMission';
  assignedMember?: Maybe<UsersPermissionsUserEntityResponse>;
  atCustomer?: Maybe<Scalars['Boolean']['output']>;
  costShape?: Maybe<Enum_Matanotrecipemission_Costshape>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  hoursPerUnit?: Maybe<Scalars['Float']['output']>;
  matanot?: Maybe<MatanotEntityResponse>;
  mesimabetahalich?: Maybe<MesimabetahalichEntityResponse>;
  mode?: Maybe<Enum_Matanotrecipemission_Mode>;
  nego?: Maybe<NegoEntityResponse>;
  notes?: Maybe<Scalars['String']['output']>;
  partof?: Maybe<PartofEntityResponse>;
  pendm?: Maybe<PendmEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  ratePerHour?: Maybe<Scalars['Float']['output']>;
  stepCapacity?: Maybe<Scalars['Int']['output']>;
  unitsPerProduct?: Maybe<Scalars['Float']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type MatanotRecipeMissionEntity = {
  __typename?: 'MatanotRecipeMissionEntity';
  attributes?: Maybe<MatanotRecipeMission>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type MatanotRecipeMissionEntityResponse = {
  __typename?: 'MatanotRecipeMissionEntityResponse';
  data?: Maybe<MatanotRecipeMissionEntity>;
};

export type MatanotRecipeMissionEntityResponseCollection = {
  __typename?: 'MatanotRecipeMissionEntityResponseCollection';
  data: Array<MatanotRecipeMissionEntity>;
  meta: ResponseCollectionMeta;
};

export type MatanotRecipeMissionFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<MatanotRecipeMissionFiltersInput>>>;
  assignedMember?: InputMaybe<UsersPermissionsUserFiltersInput>;
  atCustomer?: InputMaybe<BooleanFilterInput>;
  costShape?: InputMaybe<StringFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  hoursPerUnit?: InputMaybe<FloatFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  matanot?: InputMaybe<MatanotFiltersInput>;
  mesimabetahalich?: InputMaybe<MesimabetahalichFiltersInput>;
  mode?: InputMaybe<StringFilterInput>;
  nego?: InputMaybe<NegoFiltersInput>;
  not?: InputMaybe<MatanotRecipeMissionFiltersInput>;
  notes?: InputMaybe<StringFilterInput>;
  or?: InputMaybe<Array<InputMaybe<MatanotRecipeMissionFiltersInput>>>;
  partof?: InputMaybe<PartofFiltersInput>;
  pendm?: InputMaybe<PendmFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  ratePerHour?: InputMaybe<FloatFilterInput>;
  stepCapacity?: InputMaybe<IntFilterInput>;
  unitsPerProduct?: InputMaybe<FloatFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type MatanotRecipeMissionInput = {
  assignedMember?: InputMaybe<Scalars['ID']['input']>;
  atCustomer?: InputMaybe<Scalars['Boolean']['input']>;
  costShape?: InputMaybe<Enum_Matanotrecipemission_Costshape>;
  hoursPerUnit?: InputMaybe<Scalars['Float']['input']>;
  matanot?: InputMaybe<Scalars['ID']['input']>;
  mesimabetahalich?: InputMaybe<Scalars['ID']['input']>;
  mode?: InputMaybe<Enum_Matanotrecipemission_Mode>;
  nego?: InputMaybe<Scalars['ID']['input']>;
  notes?: InputMaybe<Scalars['String']['input']>;
  partof?: InputMaybe<Scalars['ID']['input']>;
  pendm?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  ratePerHour?: InputMaybe<Scalars['Float']['input']>;
  stepCapacity?: InputMaybe<Scalars['Int']['input']>;
  unitsPerProduct?: InputMaybe<Scalars['Float']['input']>;
};

export type MatanotRecipeMissionRelationResponseCollection = {
  __typename?: 'MatanotRecipeMissionRelationResponseCollection';
  data: Array<MatanotRecipeMissionEntity>;
};

export type MatanotRecipeResource = {
  __typename?: 'MatanotRecipeResource';
  archived?: Maybe<Scalars['Boolean']['output']>;
  archivedAt?: Maybe<Scalars['DateTime']['output']>;
  assignedMember?: Maybe<UsersPermissionsUserEntityResponse>;
  atCustomer?: Maybe<Scalars['Boolean']['output']>;
  costShape?: Maybe<Enum_Matanotreciperesource_Costshape>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  kindOf?: Maybe<Enum_Matanotreciperesource_Kindof>;
  mashabetahalich?: Maybe<MashabetahalichEntityResponse>;
  matanot?: Maybe<MatanotEntityResponse>;
  mode?: Maybe<Enum_Matanotreciperesource_Mode>;
  nego?: Maybe<NegoEntityResponse>;
  notes?: Maybe<Scalars['String']['output']>;
  pmash?: Maybe<PmashEntityResponse>;
  priceMode?: Maybe<Enum_Matanotreciperesource_Pricemode>;
  pricePerUnit?: Maybe<Scalars['Float']['output']>;
  product_variant?: Maybe<ProductVariantEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  quantityPerUnit?: Maybe<Scalars['Float']['output']>;
  stepCapacity?: Maybe<Scalars['Int']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type MatanotRecipeResourceEntity = {
  __typename?: 'MatanotRecipeResourceEntity';
  attributes?: Maybe<MatanotRecipeResource>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type MatanotRecipeResourceEntityResponse = {
  __typename?: 'MatanotRecipeResourceEntityResponse';
  data?: Maybe<MatanotRecipeResourceEntity>;
};

export type MatanotRecipeResourceEntityResponseCollection = {
  __typename?: 'MatanotRecipeResourceEntityResponseCollection';
  data: Array<MatanotRecipeResourceEntity>;
  meta: ResponseCollectionMeta;
};

export type MatanotRecipeResourceFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<MatanotRecipeResourceFiltersInput>>>;
  archived?: InputMaybe<BooleanFilterInput>;
  archivedAt?: InputMaybe<DateTimeFilterInput>;
  assignedMember?: InputMaybe<UsersPermissionsUserFiltersInput>;
  atCustomer?: InputMaybe<BooleanFilterInput>;
  costShape?: InputMaybe<StringFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  kindOf?: InputMaybe<StringFilterInput>;
  mashabetahalich?: InputMaybe<MashabetahalichFiltersInput>;
  matanot?: InputMaybe<MatanotFiltersInput>;
  mode?: InputMaybe<StringFilterInput>;
  nego?: InputMaybe<NegoFiltersInput>;
  not?: InputMaybe<MatanotRecipeResourceFiltersInput>;
  notes?: InputMaybe<StringFilterInput>;
  or?: InputMaybe<Array<InputMaybe<MatanotRecipeResourceFiltersInput>>>;
  pmash?: InputMaybe<PmashFiltersInput>;
  priceMode?: InputMaybe<StringFilterInput>;
  pricePerUnit?: InputMaybe<FloatFilterInput>;
  product_variant?: InputMaybe<ProductVariantFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  quantityPerUnit?: InputMaybe<FloatFilterInput>;
  stepCapacity?: InputMaybe<IntFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type MatanotRecipeResourceInput = {
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  archivedAt?: InputMaybe<Scalars['DateTime']['input']>;
  assignedMember?: InputMaybe<Scalars['ID']['input']>;
  atCustomer?: InputMaybe<Scalars['Boolean']['input']>;
  costShape?: InputMaybe<Enum_Matanotreciperesource_Costshape>;
  kindOf?: InputMaybe<Enum_Matanotreciperesource_Kindof>;
  mashabetahalich?: InputMaybe<Scalars['ID']['input']>;
  matanot?: InputMaybe<Scalars['ID']['input']>;
  mode?: InputMaybe<Enum_Matanotreciperesource_Mode>;
  nego?: InputMaybe<Scalars['ID']['input']>;
  notes?: InputMaybe<Scalars['String']['input']>;
  pmash?: InputMaybe<Scalars['ID']['input']>;
  priceMode?: InputMaybe<Enum_Matanotreciperesource_Pricemode>;
  pricePerUnit?: InputMaybe<Scalars['Float']['input']>;
  product_variant?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  quantityPerUnit?: InputMaybe<Scalars['Float']['input']>;
  stepCapacity?: InputMaybe<Scalars['Int']['input']>;
};

export type MatanotRecipeResourceRelationResponseCollection = {
  __typename?: 'MatanotRecipeResourceRelationResponseCollection';
  data: Array<MatanotRecipeResourceEntity>;
};

export type MatanotRelationResponseCollection = {
  __typename?: 'MatanotRelationResponseCollection';
  data: Array<MatanotEntity>;
};

export type Matanotpend = {
  __typename?: 'Matanotpend';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  forums?: Maybe<ForumRelationResponseCollection>;
  matanot?: Maybe<MatanotEntityResponse>;
  negos?: Maybe<NegoRelationResponseCollection>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  resolvedAt?: Maybe<Scalars['DateTime']['output']>;
  status_pend?: Maybe<Enum_Matanotpend_Status_Pend>;
  timegrama?: Maybe<TimegramaEntityResponse>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  votes?: Maybe<VoteRelationResponseCollection>;
};


export type MatanotpendForumsArgs = {
  filters?: InputMaybe<ForumFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MatanotpendNegosArgs = {
  filters?: InputMaybe<NegoFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MatanotpendVotesArgs = {
  filters?: InputMaybe<VoteFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type MatanotpendEntity = {
  __typename?: 'MatanotpendEntity';
  attributes?: Maybe<Matanotpend>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type MatanotpendEntityResponse = {
  __typename?: 'MatanotpendEntityResponse';
  data?: Maybe<MatanotpendEntity>;
};

export type MatanotpendEntityResponseCollection = {
  __typename?: 'MatanotpendEntityResponseCollection';
  data: Array<MatanotpendEntity>;
  meta: ResponseCollectionMeta;
};

export type MatanotpendFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<MatanotpendFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  forums?: InputMaybe<ForumFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  matanot?: InputMaybe<MatanotFiltersInput>;
  negos?: InputMaybe<NegoFiltersInput>;
  not?: InputMaybe<MatanotpendFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<MatanotpendFiltersInput>>>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  resolvedAt?: InputMaybe<DateTimeFilterInput>;
  status_pend?: InputMaybe<StringFilterInput>;
  timegrama?: InputMaybe<TimegramaFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  votes?: InputMaybe<VoteFiltersInput>;
};

export type MatanotpendInput = {
  forums?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  matanot?: InputMaybe<Scalars['ID']['input']>;
  negos?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  resolvedAt?: InputMaybe<Scalars['DateTime']['input']>;
  status_pend?: InputMaybe<Enum_Matanotpend_Status_Pend>;
  timegrama?: InputMaybe<Scalars['ID']['input']>;
  votes?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type Matbea = {
  __typename?: 'Matbea';
  code?: Maybe<Scalars['String']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  halukas?: Maybe<HalukaRelationResponseCollection>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<MatbeaRelationResponseCollection>;
  mashabetahaliches?: Maybe<MashabetahalichRelationResponseCollection>;
  matanots?: Maybe<MatanotRelationResponseCollection>;
  name?: Maybe<Scalars['String']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  ratson_proposals?: Maybe<RatsonProposalRelationResponseCollection>;
  simbol?: Maybe<Scalars['String']['output']>;
  stipend_payments?: Maybe<StipendPaymentRelationResponseCollection>;
  stipend_pledges?: Maybe<StipendPledgeRelationResponseCollection>;
  stipend_programs?: Maybe<StipendProgramRelationResponseCollection>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};


export type MatbeaHalukasArgs = {
  filters?: InputMaybe<HalukaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MatbeaLocalizationsArgs = {
  filters?: InputMaybe<MatbeaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MatbeaMashabetahalichesArgs = {
  filters?: InputMaybe<MashabetahalichFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MatbeaMatanotsArgs = {
  filters?: InputMaybe<MatanotFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MatbeaRatson_ProposalsArgs = {
  filters?: InputMaybe<RatsonProposalFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MatbeaStipend_PaymentsArgs = {
  filters?: InputMaybe<StipendPaymentFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MatbeaStipend_PledgesArgs = {
  filters?: InputMaybe<StipendPledgeFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MatbeaStipend_ProgramsArgs = {
  filters?: InputMaybe<StipendProgramFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type MatbeaEntity = {
  __typename?: 'MatbeaEntity';
  attributes?: Maybe<Matbea>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type MatbeaEntityResponse = {
  __typename?: 'MatbeaEntityResponse';
  data?: Maybe<MatbeaEntity>;
};

export type MatbeaEntityResponseCollection = {
  __typename?: 'MatbeaEntityResponseCollection';
  data: Array<MatbeaEntity>;
  meta: ResponseCollectionMeta;
};

export type MatbeaFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<MatbeaFiltersInput>>>;
  code?: InputMaybe<StringFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  halukas?: InputMaybe<HalukaFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<MatbeaFiltersInput>;
  mashabetahaliches?: InputMaybe<MashabetahalichFiltersInput>;
  matanots?: InputMaybe<MatanotFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<MatbeaFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<MatbeaFiltersInput>>>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  ratson_proposals?: InputMaybe<RatsonProposalFiltersInput>;
  simbol?: InputMaybe<StringFilterInput>;
  stipend_payments?: InputMaybe<StipendPaymentFiltersInput>;
  stipend_pledges?: InputMaybe<StipendPledgeFiltersInput>;
  stipend_programs?: InputMaybe<StipendProgramFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type MatbeaInput = {
  code?: InputMaybe<Scalars['String']['input']>;
  halukas?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  mashabetahaliches?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  matanots?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  name?: InputMaybe<Scalars['String']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  ratson_proposals?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  simbol?: InputMaybe<Scalars['String']['input']>;
  stipend_payments?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  stipend_pledges?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  stipend_programs?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type MatbeaRelationResponseCollection = {
  __typename?: 'MatbeaRelationResponseCollection';
  data: Array<MatbeaEntity>;
};

export type MatchSuggestion = {
  __typename?: 'MatchSuggestion';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  kind: Enum_Matchsuggestion_Kind;
  matchedOn?: Maybe<Scalars['JSON']['output']>;
  notifiedAt?: Maybe<Scalars['DateTime']['output']>;
  open_mashaabim?: Maybe<OpenMashaabimEntityResponse>;
  open_mission?: Maybe<OpenMissionEntityResponse>;
  score?: Maybe<Scalars['Int']['output']>;
  source?: Maybe<Enum_Matchsuggestion_Source>;
  status?: Maybe<Enum_Matchsuggestion_Status>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  user?: Maybe<UsersPermissionsUserEntityResponse>;
};

export type MatchSuggestionEntity = {
  __typename?: 'MatchSuggestionEntity';
  attributes?: Maybe<MatchSuggestion>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type MatchSuggestionEntityResponse = {
  __typename?: 'MatchSuggestionEntityResponse';
  data?: Maybe<MatchSuggestionEntity>;
};

export type MatchSuggestionEntityResponseCollection = {
  __typename?: 'MatchSuggestionEntityResponseCollection';
  data: Array<MatchSuggestionEntity>;
  meta: ResponseCollectionMeta;
};

export type MatchSuggestionFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<MatchSuggestionFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  kind?: InputMaybe<StringFilterInput>;
  matchedOn?: InputMaybe<JsonFilterInput>;
  not?: InputMaybe<MatchSuggestionFiltersInput>;
  notifiedAt?: InputMaybe<DateTimeFilterInput>;
  open_mashaabim?: InputMaybe<OpenMashaabimFiltersInput>;
  open_mission?: InputMaybe<OpenMissionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<MatchSuggestionFiltersInput>>>;
  score?: InputMaybe<IntFilterInput>;
  source?: InputMaybe<StringFilterInput>;
  status?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  user?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type MatchSuggestionInput = {
  kind?: InputMaybe<Enum_Matchsuggestion_Kind>;
  matchedOn?: InputMaybe<Scalars['JSON']['input']>;
  notifiedAt?: InputMaybe<Scalars['DateTime']['input']>;
  open_mashaabim?: InputMaybe<Scalars['ID']['input']>;
  open_mission?: InputMaybe<Scalars['ID']['input']>;
  score?: InputMaybe<Scalars['Int']['input']>;
  source?: InputMaybe<Enum_Matchsuggestion_Source>;
  status?: InputMaybe<Enum_Matchsuggestion_Status>;
  user?: InputMaybe<Scalars['ID']['input']>;
};

export type MatchSuggestionRelationResponseCollection = {
  __typename?: 'MatchSuggestionRelationResponseCollection';
  data: Array<MatchSuggestionEntity>;
};

export type Mesimabetahalich = {
  __typename?: 'Mesimabetahalich';
  activeTimer?: Maybe<TimerEntityResponse>;
  acts?: Maybe<ActRelationResponseCollection>;
  admaticedai?: Maybe<Scalars['DateTime']['output']>;
  archiveEffectiveFrom?: Maybe<Scalars['DateTime']['output']>;
  archive_decisions?: Maybe<DecisionRelationResponseCollection>;
  baseRate?: Maybe<Scalars['Float']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  dates?: Maybe<Scalars['DateTime']['output']>;
  decisions?: Maybe<DecisionRelationResponseCollection>;
  descrip?: Maybe<Scalars['String']['output']>;
  dormancyDays?: Maybe<Scalars['Int']['output']>;
  entryCurrency?: Maybe<Scalars['String']['output']>;
  entryRate?: Maybe<Scalars['Float']['output']>;
  finiapruvals?: Maybe<FiniapruvalRelationResponseCollection>;
  finnished?: Maybe<Scalars['Boolean']['output']>;
  finnished_missions?: Maybe<FinnishedMissionRelationResponseCollection>;
  forappruval?: Maybe<Scalars['Boolean']['output']>;
  forums?: Maybe<ForumRelationResponseCollection>;
  hearotMeyuchadot?: Maybe<Scalars['String']['output']>;
  hoursassinged?: Maybe<Scalars['Float']['output']>;
  howmanyhoursalready?: Maybe<Scalars['Float']['output']>;
  isMust?: Maybe<Scalars['Boolean']['output']>;
  isYesod?: Maybe<Scalars['Boolean']['output']>;
  isglobal?: Maybe<Scalars['Boolean']['output']>;
  iskvua?: Maybe<Scalars['Boolean']['output']>;
  lifecycle?: Maybe<Enum_Mesimabetahalich_Lifecycle>;
  matanot_recipe_missions?: Maybe<MatanotRecipeMissionRelationResponseCollection>;
  mission?: Maybe<MissionEntityResponse>;
  monter?: Maybe<Array<Maybe<ComponentNewMonter>>>;
  monters?: Maybe<MonterRelationResponseCollection>;
  name?: Maybe<Scalars['String']['output']>;
  open_missions?: Maybe<OpenMissionRelationResponseCollection>;
  partofs?: Maybe<PartofRelationResponseCollection>;
  perhour?: Maybe<Scalars['Float']['output']>;
  privatlinks?: Maybe<Scalars['String']['output']>;
  project?: Maybe<ProjectEntityResponse>;
  publicklinks?: Maybe<Scalars['String']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  seeders?: Maybe<SeederRelationResponseCollection>;
  sheirut_fulfillments?: Maybe<SheirutFulfillmentRelationResponseCollection>;
  shiftRules?: Maybe<Scalars['JSON']['output']>;
  shiftRulesAt?: Maybe<Scalars['DateTime']['output']>;
  shiftsMax?: Maybe<Scalars['Int']['output']>;
  shiftsMin?: Maybe<Scalars['Int']['output']>;
  start?: Maybe<Scalars['DateTime']['output']>;
  status?: Maybe<Scalars['Int']['output']>;
  stipendCostShare?: Maybe<Scalars['Float']['output']>;
  stipendFunder?: Maybe<UsersPermissionsUserEntityResponse>;
  stipendMode?: Maybe<Enum_Mesimabetahalich_Stipendmode>;
  stipendRate?: Maybe<Scalars['Float']['output']>;
  stipend_pledges?: Maybe<StipendPledgeRelationResponseCollection>;
  stname: Scalars['String']['output'];
  tafkidims?: Maybe<TafkidimRelationResponseCollection>;
  timegramas?: Maybe<TimegramaRelationResponseCollection>;
  timer?: Maybe<Scalars['Float']['output']>;
  timers?: Maybe<TimerRelationResponseCollection>;
  totalHoursSaved?: Maybe<Scalars['Float']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
  zohars?: Maybe<ZoharRelationResponseCollection>;
};


export type MesimabetahalichActsArgs = {
  filters?: InputMaybe<ActFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MesimabetahalichArchive_DecisionsArgs = {
  filters?: InputMaybe<DecisionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MesimabetahalichDecisionsArgs = {
  filters?: InputMaybe<DecisionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MesimabetahalichFiniapruvalsArgs = {
  filters?: InputMaybe<FiniapruvalFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MesimabetahalichFinnished_MissionsArgs = {
  filters?: InputMaybe<FinnishedMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MesimabetahalichForumsArgs = {
  filters?: InputMaybe<ForumFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MesimabetahalichMatanot_Recipe_MissionsArgs = {
  filters?: InputMaybe<MatanotRecipeMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MesimabetahalichMonterArgs = {
  filters?: InputMaybe<ComponentNewMonterFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MesimabetahalichMontersArgs = {
  filters?: InputMaybe<MonterFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MesimabetahalichOpen_MissionsArgs = {
  filters?: InputMaybe<OpenMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MesimabetahalichPartofsArgs = {
  filters?: InputMaybe<PartofFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MesimabetahalichSeedersArgs = {
  filters?: InputMaybe<SeederFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MesimabetahalichSheirut_FulfillmentsArgs = {
  filters?: InputMaybe<SheirutFulfillmentFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MesimabetahalichStipend_PledgesArgs = {
  filters?: InputMaybe<StipendPledgeFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MesimabetahalichTafkidimsArgs = {
  filters?: InputMaybe<TafkidimFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MesimabetahalichTimegramasArgs = {
  filters?: InputMaybe<TimegramaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MesimabetahalichTimersArgs = {
  filters?: InputMaybe<TimerFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MesimabetahalichZoharsArgs = {
  filters?: InputMaybe<ZoharFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type MesimabetahalichEntity = {
  __typename?: 'MesimabetahalichEntity';
  attributes?: Maybe<Mesimabetahalich>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type MesimabetahalichEntityResponse = {
  __typename?: 'MesimabetahalichEntityResponse';
  data?: Maybe<MesimabetahalichEntity>;
};

export type MesimabetahalichEntityResponseCollection = {
  __typename?: 'MesimabetahalichEntityResponseCollection';
  data: Array<MesimabetahalichEntity>;
  meta: ResponseCollectionMeta;
};

export type MesimabetahalichFiltersInput = {
  activeTimer?: InputMaybe<TimerFiltersInput>;
  acts?: InputMaybe<ActFiltersInput>;
  admaticedai?: InputMaybe<DateTimeFilterInput>;
  and?: InputMaybe<Array<InputMaybe<MesimabetahalichFiltersInput>>>;
  archiveEffectiveFrom?: InputMaybe<DateTimeFilterInput>;
  archive_decisions?: InputMaybe<DecisionFiltersInput>;
  baseRate?: InputMaybe<FloatFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  dates?: InputMaybe<DateTimeFilterInput>;
  decisions?: InputMaybe<DecisionFiltersInput>;
  descrip?: InputMaybe<StringFilterInput>;
  dormancyDays?: InputMaybe<IntFilterInput>;
  entryCurrency?: InputMaybe<StringFilterInput>;
  entryRate?: InputMaybe<FloatFilterInput>;
  finiapruvals?: InputMaybe<FiniapruvalFiltersInput>;
  finnished?: InputMaybe<BooleanFilterInput>;
  finnished_missions?: InputMaybe<FinnishedMissionFiltersInput>;
  forappruval?: InputMaybe<BooleanFilterInput>;
  forums?: InputMaybe<ForumFiltersInput>;
  hearotMeyuchadot?: InputMaybe<StringFilterInput>;
  hoursassinged?: InputMaybe<FloatFilterInput>;
  howmanyhoursalready?: InputMaybe<FloatFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  isMust?: InputMaybe<BooleanFilterInput>;
  isYesod?: InputMaybe<BooleanFilterInput>;
  isglobal?: InputMaybe<BooleanFilterInput>;
  iskvua?: InputMaybe<BooleanFilterInput>;
  lifecycle?: InputMaybe<StringFilterInput>;
  matanot_recipe_missions?: InputMaybe<MatanotRecipeMissionFiltersInput>;
  mission?: InputMaybe<MissionFiltersInput>;
  monter?: InputMaybe<ComponentNewMonterFiltersInput>;
  monters?: InputMaybe<MonterFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<MesimabetahalichFiltersInput>;
  open_missions?: InputMaybe<OpenMissionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<MesimabetahalichFiltersInput>>>;
  partofs?: InputMaybe<PartofFiltersInput>;
  perhour?: InputMaybe<FloatFilterInput>;
  privatlinks?: InputMaybe<StringFilterInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  publicklinks?: InputMaybe<StringFilterInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  seeders?: InputMaybe<SeederFiltersInput>;
  sheirut_fulfillments?: InputMaybe<SheirutFulfillmentFiltersInput>;
  shiftRules?: InputMaybe<JsonFilterInput>;
  shiftRulesAt?: InputMaybe<DateTimeFilterInput>;
  shiftsMax?: InputMaybe<IntFilterInput>;
  shiftsMin?: InputMaybe<IntFilterInput>;
  start?: InputMaybe<DateTimeFilterInput>;
  status?: InputMaybe<IntFilterInput>;
  stipendCostShare?: InputMaybe<FloatFilterInput>;
  stipendFunder?: InputMaybe<UsersPermissionsUserFiltersInput>;
  stipendMode?: InputMaybe<StringFilterInput>;
  stipendRate?: InputMaybe<FloatFilterInput>;
  stipend_pledges?: InputMaybe<StipendPledgeFiltersInput>;
  stname?: InputMaybe<StringFilterInput>;
  tafkidims?: InputMaybe<TafkidimFiltersInput>;
  timegramas?: InputMaybe<TimegramaFiltersInput>;
  timer?: InputMaybe<FloatFilterInput>;
  timers?: InputMaybe<TimerFiltersInput>;
  totalHoursSaved?: InputMaybe<FloatFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
  zohars?: InputMaybe<ZoharFiltersInput>;
};

export type MesimabetahalichInput = {
  activeTimer?: InputMaybe<Scalars['ID']['input']>;
  acts?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  admaticedai?: InputMaybe<Scalars['DateTime']['input']>;
  archiveEffectiveFrom?: InputMaybe<Scalars['DateTime']['input']>;
  archive_decisions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  baseRate?: InputMaybe<Scalars['Float']['input']>;
  dates?: InputMaybe<Scalars['DateTime']['input']>;
  decisions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  descrip?: InputMaybe<Scalars['String']['input']>;
  dormancyDays?: InputMaybe<Scalars['Int']['input']>;
  entryCurrency?: InputMaybe<Scalars['String']['input']>;
  entryRate?: InputMaybe<Scalars['Float']['input']>;
  finiapruvals?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  finnished?: InputMaybe<Scalars['Boolean']['input']>;
  finnished_missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  forappruval?: InputMaybe<Scalars['Boolean']['input']>;
  forums?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  hearotMeyuchadot?: InputMaybe<Scalars['String']['input']>;
  hoursassinged?: InputMaybe<Scalars['Float']['input']>;
  howmanyhoursalready?: InputMaybe<Scalars['Float']['input']>;
  isMust?: InputMaybe<Scalars['Boolean']['input']>;
  isYesod?: InputMaybe<Scalars['Boolean']['input']>;
  isglobal?: InputMaybe<Scalars['Boolean']['input']>;
  iskvua?: InputMaybe<Scalars['Boolean']['input']>;
  lifecycle?: InputMaybe<Enum_Mesimabetahalich_Lifecycle>;
  matanot_recipe_missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  mission?: InputMaybe<Scalars['ID']['input']>;
  monter?: InputMaybe<Array<InputMaybe<ComponentNewMonterInput>>>;
  monters?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  name?: InputMaybe<Scalars['String']['input']>;
  open_missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  partofs?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  perhour?: InputMaybe<Scalars['Float']['input']>;
  privatlinks?: InputMaybe<Scalars['String']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  publicklinks?: InputMaybe<Scalars['String']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  seeders?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sheirut_fulfillments?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  shiftRules?: InputMaybe<Scalars['JSON']['input']>;
  shiftRulesAt?: InputMaybe<Scalars['DateTime']['input']>;
  shiftsMax?: InputMaybe<Scalars['Int']['input']>;
  shiftsMin?: InputMaybe<Scalars['Int']['input']>;
  start?: InputMaybe<Scalars['DateTime']['input']>;
  status?: InputMaybe<Scalars['Int']['input']>;
  stipendCostShare?: InputMaybe<Scalars['Float']['input']>;
  stipendFunder?: InputMaybe<Scalars['ID']['input']>;
  stipendMode?: InputMaybe<Enum_Mesimabetahalich_Stipendmode>;
  stipendRate?: InputMaybe<Scalars['Float']['input']>;
  stipend_pledges?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  stname?: InputMaybe<Scalars['String']['input']>;
  tafkidims?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  timegramas?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  timer?: InputMaybe<Scalars['Float']['input']>;
  timers?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  totalHoursSaved?: InputMaybe<Scalars['Float']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
  zohars?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type MesimabetahalichRelationResponseCollection = {
  __typename?: 'MesimabetahalichRelationResponseCollection';
  data: Array<MesimabetahalichEntity>;
};

export type Message = {
  __typename?: 'Message';
  archived?: Maybe<Scalars['Boolean']['output']>;
  content?: Maybe<Scalars['String']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  editHistory?: Maybe<Array<Maybe<ComponentNewEdits>>>;
  fid?: Maybe<Scalars['Int']['output']>;
  forum?: Maybe<ForumEntityResponse>;
  guestName?: Maybe<Scalars['String']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  raplyTo?: Maybe<MessageEntityResponse>;
  replys?: Maybe<MessageRelationResponseCollection>;
  seen?: Maybe<Array<Maybe<ComponentNewSeen>>>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
  via?: Maybe<Enum_Message_Via>;
  when?: Maybe<Scalars['DateTime']['output']>;
};


export type MessageEditHistoryArgs = {
  filters?: InputMaybe<ComponentNewEditsFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MessageReplysArgs = {
  filters?: InputMaybe<MessageFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MessageSeenArgs = {
  filters?: InputMaybe<ComponentNewSeenFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type MessageEntity = {
  __typename?: 'MessageEntity';
  attributes?: Maybe<Message>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type MessageEntityResponse = {
  __typename?: 'MessageEntityResponse';
  data?: Maybe<MessageEntity>;
};

export type MessageEntityResponseCollection = {
  __typename?: 'MessageEntityResponseCollection';
  data: Array<MessageEntity>;
  meta: ResponseCollectionMeta;
};

export type MessageFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<MessageFiltersInput>>>;
  archived?: InputMaybe<BooleanFilterInput>;
  content?: InputMaybe<StringFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  editHistory?: InputMaybe<ComponentNewEditsFiltersInput>;
  fid?: InputMaybe<IntFilterInput>;
  forum?: InputMaybe<ForumFiltersInput>;
  guestName?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  not?: InputMaybe<MessageFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<MessageFiltersInput>>>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  raplyTo?: InputMaybe<MessageFiltersInput>;
  replys?: InputMaybe<MessageFiltersInput>;
  seen?: InputMaybe<ComponentNewSeenFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
  via?: InputMaybe<StringFilterInput>;
  when?: InputMaybe<DateTimeFilterInput>;
};

export type MessageInput = {
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  content?: InputMaybe<Scalars['String']['input']>;
  editHistory?: InputMaybe<Array<InputMaybe<ComponentNewEditsInput>>>;
  fid?: InputMaybe<Scalars['Int']['input']>;
  forum?: InputMaybe<Scalars['ID']['input']>;
  guestName?: InputMaybe<Scalars['String']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  raplyTo?: InputMaybe<Scalars['ID']['input']>;
  replys?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  seen?: InputMaybe<Array<InputMaybe<ComponentNewSeenInput>>>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
  via?: InputMaybe<Enum_Message_Via>;
  when?: InputMaybe<Scalars['DateTime']['input']>;
};

export type MessageRelationResponseCollection = {
  __typename?: 'MessageRelationResponseCollection';
  data: Array<MessageEntity>;
};

export type Mission = {
  __typename?: 'Mission';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  descrip?: Maybe<Scalars['String']['output']>;
  embedding_id?: Maybe<Scalars['String']['output']>;
  finnished_missions?: Maybe<FinnishedMissionRelationResponseCollection>;
  kindOf?: Maybe<Enum_Mission_Kindof>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<MissionRelationResponseCollection>;
  matanots?: Maybe<MatanotRelationResponseCollection>;
  mesimabetahaliches?: Maybe<MesimabetahalichRelationResponseCollection>;
  missionName: Scalars['String']['output'];
  mission_offers?: Maybe<MissionOfferRelationResponseCollection>;
  negos?: Maybe<NegoRelationResponseCollection>;
  open_missions?: Maybe<OpenMissionRelationResponseCollection>;
  pendms?: Maybe<PendmRelationResponseCollection>;
  projects?: Maybe<ProjectRelationResponseCollection>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  ratsons?: Maybe<RatsonRelationResponseCollection>;
  skills?: Maybe<SkillRelationResponseCollection>;
  synonyms?: Maybe<Scalars['JSON']['output']>;
  tafkidims?: Maybe<TafkidimRelationResponseCollection>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  usage_count?: Maybe<Scalars['Int']['output']>;
  users_can_do?: Maybe<UsersPermissionsUserRelationResponseCollection>;
  work_ways?: Maybe<WorkWayRelationResponseCollection>;
};


export type MissionFinnished_MissionsArgs = {
  filters?: InputMaybe<FinnishedMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MissionLocalizationsArgs = {
  filters?: InputMaybe<MissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MissionMatanotsArgs = {
  filters?: InputMaybe<MatanotFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MissionMesimabetahalichesArgs = {
  filters?: InputMaybe<MesimabetahalichFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MissionMission_OffersArgs = {
  filters?: InputMaybe<MissionOfferFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MissionNegosArgs = {
  filters?: InputMaybe<NegoFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MissionOpen_MissionsArgs = {
  filters?: InputMaybe<OpenMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MissionPendmsArgs = {
  filters?: InputMaybe<PendmFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MissionProjectsArgs = {
  filters?: InputMaybe<ProjectFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MissionRatsonsArgs = {
  filters?: InputMaybe<RatsonFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MissionSkillsArgs = {
  filters?: InputMaybe<SkillFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MissionTafkidimsArgs = {
  filters?: InputMaybe<TafkidimFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MissionUsers_Can_DoArgs = {
  filters?: InputMaybe<UsersPermissionsUserFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type MissionWork_WaysArgs = {
  filters?: InputMaybe<WorkWayFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type MissionEntity = {
  __typename?: 'MissionEntity';
  attributes?: Maybe<Mission>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type MissionEntityResponse = {
  __typename?: 'MissionEntityResponse';
  data?: Maybe<MissionEntity>;
};

export type MissionEntityResponseCollection = {
  __typename?: 'MissionEntityResponseCollection';
  data: Array<MissionEntity>;
  meta: ResponseCollectionMeta;
};

export type MissionFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<MissionFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  descrip?: InputMaybe<StringFilterInput>;
  embedding_id?: InputMaybe<StringFilterInput>;
  finnished_missions?: InputMaybe<FinnishedMissionFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  kindOf?: InputMaybe<StringFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<MissionFiltersInput>;
  matanots?: InputMaybe<MatanotFiltersInput>;
  mesimabetahaliches?: InputMaybe<MesimabetahalichFiltersInput>;
  missionName?: InputMaybe<StringFilterInput>;
  mission_offers?: InputMaybe<MissionOfferFiltersInput>;
  negos?: InputMaybe<NegoFiltersInput>;
  not?: InputMaybe<MissionFiltersInput>;
  open_missions?: InputMaybe<OpenMissionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<MissionFiltersInput>>>;
  pendms?: InputMaybe<PendmFiltersInput>;
  projects?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  ratsons?: InputMaybe<RatsonFiltersInput>;
  skills?: InputMaybe<SkillFiltersInput>;
  synonyms?: InputMaybe<JsonFilterInput>;
  tafkidims?: InputMaybe<TafkidimFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  usage_count?: InputMaybe<IntFilterInput>;
  users_can_do?: InputMaybe<UsersPermissionsUserFiltersInput>;
  work_ways?: InputMaybe<WorkWayFiltersInput>;
};

export type MissionInput = {
  descrip?: InputMaybe<Scalars['String']['input']>;
  embedding_id?: InputMaybe<Scalars['String']['input']>;
  finnished_missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  kindOf?: InputMaybe<Enum_Mission_Kindof>;
  matanots?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  mesimabetahaliches?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  missionName?: InputMaybe<Scalars['String']['input']>;
  mission_offers?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  negos?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  open_missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pendms?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  projects?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  ratsons?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  skills?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  synonyms?: InputMaybe<Scalars['JSON']['input']>;
  tafkidims?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  usage_count?: InputMaybe<Scalars['Int']['input']>;
  users_can_do?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  work_ways?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type MissionOffer = {
  __typename?: 'MissionOffer';
  active?: Maybe<Scalars['Boolean']['output']>;
  archived?: Maybe<Scalars['Boolean']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  currency?: Maybe<MatbeaEntityResponse>;
  descrip?: Maybe<Scalars['String']['output']>;
  entryCurrency?: Maybe<Scalars['String']['output']>;
  entryRate?: Maybe<Scalars['Float']['output']>;
  hours?: Maybe<Scalars['Float']['output']>;
  location?: Maybe<ComponentNewLocation>;
  mission?: Maybe<MissionEntityResponse>;
  name?: Maybe<Scalars['String']['output']>;
  note?: Maybe<Scalars['String']['output']>;
  perhour?: Maybe<Scalars['Float']['output']>;
  price?: Maybe<Scalars['Float']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
};

export type MissionOfferEntity = {
  __typename?: 'MissionOfferEntity';
  attributes?: Maybe<MissionOffer>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type MissionOfferEntityResponse = {
  __typename?: 'MissionOfferEntityResponse';
  data?: Maybe<MissionOfferEntity>;
};

export type MissionOfferEntityResponseCollection = {
  __typename?: 'MissionOfferEntityResponseCollection';
  data: Array<MissionOfferEntity>;
  meta: ResponseCollectionMeta;
};

export type MissionOfferFiltersInput = {
  active?: InputMaybe<BooleanFilterInput>;
  and?: InputMaybe<Array<InputMaybe<MissionOfferFiltersInput>>>;
  archived?: InputMaybe<BooleanFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  currency?: InputMaybe<MatbeaFiltersInput>;
  descrip?: InputMaybe<StringFilterInput>;
  entryCurrency?: InputMaybe<StringFilterInput>;
  entryRate?: InputMaybe<FloatFilterInput>;
  hours?: InputMaybe<FloatFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  location?: InputMaybe<ComponentNewLocationFiltersInput>;
  mission?: InputMaybe<MissionFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<MissionOfferFiltersInput>;
  note?: InputMaybe<StringFilterInput>;
  or?: InputMaybe<Array<InputMaybe<MissionOfferFiltersInput>>>;
  perhour?: InputMaybe<FloatFilterInput>;
  price?: InputMaybe<FloatFilterInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type MissionOfferInput = {
  active?: InputMaybe<Scalars['Boolean']['input']>;
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  currency?: InputMaybe<Scalars['ID']['input']>;
  descrip?: InputMaybe<Scalars['String']['input']>;
  entryCurrency?: InputMaybe<Scalars['String']['input']>;
  entryRate?: InputMaybe<Scalars['Float']['input']>;
  hours?: InputMaybe<Scalars['Float']['input']>;
  location?: InputMaybe<ComponentNewLocationInput>;
  mission?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  note?: InputMaybe<Scalars['String']['input']>;
  perhour?: InputMaybe<Scalars['Float']['input']>;
  price?: InputMaybe<Scalars['Float']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
};

export type MissionOfferRelationResponseCollection = {
  __typename?: 'MissionOfferRelationResponseCollection';
  data: Array<MissionOfferEntity>;
};

export type MissionRelationResponseCollection = {
  __typename?: 'MissionRelationResponseCollection';
  data: Array<MissionEntity>;
};

export type Mode = {
  __typename?: 'Mode';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  name?: Maybe<Scalars['String']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  sps?: Maybe<SpRelationResponseCollection>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  yat?: Maybe<YatEntityResponse>;
};


export type ModeSpsArgs = {
  filters?: InputMaybe<SpFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type ModeEntity = {
  __typename?: 'ModeEntity';
  attributes?: Maybe<Mode>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type ModeEntityResponse = {
  __typename?: 'ModeEntityResponse';
  data?: Maybe<ModeEntity>;
};

export type ModeEntityResponseCollection = {
  __typename?: 'ModeEntityResponseCollection';
  data: Array<ModeEntity>;
  meta: ResponseCollectionMeta;
};

export type ModeFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ModeFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<ModeFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ModeFiltersInput>>>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  sps?: InputMaybe<SpFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  yat?: InputMaybe<YatFiltersInput>;
};

export type ModeInput = {
  name?: InputMaybe<Scalars['String']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  sps?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  yat?: InputMaybe<Scalars['ID']['input']>;
};

export type ModeRelationResponseCollection = {
  __typename?: 'ModeRelationResponseCollection';
  data: Array<ModeEntity>;
};

export type Monter = {
  __typename?: 'Monter';
  ani?: Maybe<Scalars['String']['output']>;
  archived?: Maybe<Scalars['Boolean']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  done?: Maybe<Scalars['Boolean']['output']>;
  finish?: Maybe<Scalars['DateTime']['output']>;
  mesimabetahalich?: Maybe<MesimabetahalichEntityResponse>;
  sale?: Maybe<SaleEntityResponse>;
  sheirut?: Maybe<SheirutEntityResponse>;
  start?: Maybe<Scalars['DateTime']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  want?: Maybe<WantEntityResponse>;
};

export type MonterEntity = {
  __typename?: 'MonterEntity';
  attributes?: Maybe<Monter>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type MonterEntityResponse = {
  __typename?: 'MonterEntityResponse';
  data?: Maybe<MonterEntity>;
};

export type MonterEntityResponseCollection = {
  __typename?: 'MonterEntityResponseCollection';
  data: Array<MonterEntity>;
  meta: ResponseCollectionMeta;
};

export type MonterFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<MonterFiltersInput>>>;
  ani?: InputMaybe<StringFilterInput>;
  archived?: InputMaybe<BooleanFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  done?: InputMaybe<BooleanFilterInput>;
  finish?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  mesimabetahalich?: InputMaybe<MesimabetahalichFiltersInput>;
  not?: InputMaybe<MonterFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<MonterFiltersInput>>>;
  sale?: InputMaybe<SaleFiltersInput>;
  sheirut?: InputMaybe<SheirutFiltersInput>;
  start?: InputMaybe<DateTimeFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  want?: InputMaybe<WantFiltersInput>;
};

export type MonterInput = {
  ani?: InputMaybe<Scalars['String']['input']>;
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  done?: InputMaybe<Scalars['Boolean']['input']>;
  finish?: InputMaybe<Scalars['DateTime']['input']>;
  mesimabetahalich?: InputMaybe<Scalars['ID']['input']>;
  sale?: InputMaybe<Scalars['ID']['input']>;
  sheirut?: InputMaybe<Scalars['ID']['input']>;
  start?: InputMaybe<Scalars['DateTime']['input']>;
  want?: InputMaybe<Scalars['ID']['input']>;
};

export type MonterRelationResponseCollection = {
  __typename?: 'MonterRelationResponseCollection';
  data: Array<MonterEntity>;
};

export type Mutation = {
  __typename?: 'Mutation';
  /** Change user password. Confirm with the current password. */
  changePassword?: Maybe<UsersPermissionsLoginPayload>;
  createAct?: Maybe<ActEntityResponse>;
  createActLocalization?: Maybe<ActEntityResponse>;
  createActt?: Maybe<ActtEntityResponse>;
  createAiKey?: Maybe<AiKeyEntityResponse>;
  createAmanaAnswer?: Maybe<AmanaAnswerEntityResponse>;
  createAmanaIntention?: Maybe<AmanaIntentionEntityResponse>;
  createAmanaProposal?: Maybe<AmanaProposalEntityResponse>;
  createAmanaSaying?: Maybe<AmanaSayingEntityResponse>;
  createAmanaSignature?: Maybe<AmanaSignatureEntityResponse>;
  createAmanaText?: Maybe<AmanaTextEntityResponse>;
  createAmanaVersion?: Maybe<AmanaVersionEntityResponse>;
  createApiKey?: Maybe<ApiKeyEntityResponse>;
  createArgument?: Maybe<ArgumentEntityResponse>;
  createAsk?: Maybe<AskEntityResponse>;
  createAskm?: Maybe<AskmEntityResponse>;
  createAskwant?: Maybe<AskwantEntityResponse>;
  createAssistantSession?: Maybe<AssistantSessionEntityResponse>;
  createBakasha?: Maybe<BakashaEntityResponse>;
  createCategory?: Maybe<CategoryEntityResponse>;
  createCategoryLocalization?: Maybe<CategoryEntityResponse>;
  createChezin?: Maybe<ChezinEntityResponse>;
  createChezinLocalization?: Maybe<ChezinEntityResponse>;
  createClause?: Maybe<ClauseEntityResponse>;
  createConsentEvent?: Maybe<ConsentEventEntityResponse>;
  createContentReport?: Maybe<ContentReportEntityResponse>;
  createConventionText?: Maybe<ConventionTextEntityResponse>;
  createConventionTextLocalization?: Maybe<ConventionTextEntityResponse>;
  createCuntry?: Maybe<CuntryEntityResponse>;
  createCuntryLocalization?: Maybe<CuntryEntityResponse>;
  createDea?: Maybe<DeaEntityResponse>;
  createDeal?: Maybe<DealEntityResponse>;
  createDecision?: Maybe<DecisionEntityResponse>;
  createDeffinition?: Maybe<DeffinitionEntityResponse>;
  createDeffinitionLocalization?: Maybe<DeffinitionEntityResponse>;
  createDemoRequest?: Maybe<DemoRequestEntityResponse>;
  createDiscoveryPref?: Maybe<DiscoveryPrefEntityResponse>;
  createEventRegistration?: Maybe<EventRegistrationEntityResponse>;
  createFiltertag?: Maybe<FiltertagEntityResponse>;
  createFiltertagLocalization?: Maybe<FiltertagEntityResponse>;
  createFiniapruval?: Maybe<FiniapruvalEntityResponse>;
  createFinnishedMission?: Maybe<FinnishedMissionEntityResponse>;
  createFinnishedMissionLocalization?: Maybe<FinnishedMissionEntityResponse>;
  createForum?: Maybe<ForumEntityResponse>;
  createForumLastSeen?: Maybe<ForumLastSeenEntityResponse>;
  createFulfillmentStep?: Maybe<FulfillmentStepEntityResponse>;
  createFxRate?: Maybe<FxRateEntityResponse>;
  createGrowthProspect?: Maybe<GrowthProspectEntityResponse>;
  createHaamada?: Maybe<HaamadaEntityResponse>;
  createHaamadapruv?: Maybe<HaamadapruvEntityResponse>;
  createHaluka?: Maybe<HalukaEntityResponse>;
  createHalukaLocalization?: Maybe<HalukaEntityResponse>;
  createHatzaa?: Maybe<HatzaaEntityResponse>;
  createHazbaah?: Maybe<HazbaahEntityResponse>;
  createIssue?: Maybe<IssueEntityResponse>;
  createLead?: Maybe<LeadEntityResponse>;
  createLeadActivity?: Maybe<LeadActivityEntityResponse>;
  createMaagad?: Maybe<MaagadEntityResponse>;
  createMaagadMember?: Maybe<MaagadMemberEntityResponse>;
  createMaagadOffer?: Maybe<MaagadOfferEntityResponse>;
  createMaap?: Maybe<MaapEntityResponse>;
  createMaapLocalization?: Maybe<MaapEntityResponse>;
  createMachshir?: Maybe<MachshirEntityResponse>;
  createMashaabim?: Maybe<MashaabimEntityResponse>;
  createMashaabimLocalization?: Maybe<MashaabimEntityResponse>;
  createMashabetahalich?: Maybe<MashabetahalichEntityResponse>;
  createMatanot?: Maybe<MatanotEntityResponse>;
  createMatanotLocalization?: Maybe<MatanotEntityResponse>;
  createMatanotRecipeMission?: Maybe<MatanotRecipeMissionEntityResponse>;
  createMatanotRecipeResource?: Maybe<MatanotRecipeResourceEntityResponse>;
  createMatanotpend?: Maybe<MatanotpendEntityResponse>;
  createMatbea?: Maybe<MatbeaEntityResponse>;
  createMatbeaLocalization?: Maybe<MatbeaEntityResponse>;
  createMatchSuggestion?: Maybe<MatchSuggestionEntityResponse>;
  createMesimabetahalich?: Maybe<MesimabetahalichEntityResponse>;
  createMessage?: Maybe<MessageEntityResponse>;
  createMission?: Maybe<MissionEntityResponse>;
  createMissionLocalization?: Maybe<MissionEntityResponse>;
  createMissionOffer?: Maybe<MissionOfferEntityResponse>;
  createMode?: Maybe<ModeEntityResponse>;
  createMonter?: Maybe<MonterEntityResponse>;
  createNego?: Maybe<NegoEntityResponse>;
  createNegoMash?: Maybe<NegoMashEntityResponse>;
  createNegopendmission?: Maybe<NegopendmissionEntityResponse>;
  createNegotiation?: Maybe<NegotiationEntityResponse>;
  createNoticeDismissal?: Maybe<NoticeDismissalEntityResponse>;
  createNoticePref?: Maybe<NoticePrefEntityResponse>;
  createOpenMashaabim?: Maybe<OpenMashaabimEntityResponse>;
  createOpenMashaabimLocalization?: Maybe<OpenMashaabimEntityResponse>;
  createOpenMission?: Maybe<OpenMissionEntityResponse>;
  createOpenMissionLocalization?: Maybe<OpenMissionEntityResponse>;
  createOpportunity?: Maybe<OpportunityEntityResponse>;
  createOrder?: Maybe<OrderEntityResponse>;
  createOrderLine?: Maybe<OrderLineEntityResponse>;
  createOutreach?: Maybe<OutreachEntityResponse>;
  createPartof?: Maybe<PartofEntityResponse>;
  createPendm?: Maybe<PendmEntityResponse>;
  createPgisha?: Maybe<PgishaEntityResponse>;
  createPgishaLocalization?: Maybe<PgishaEntityResponse>;
  createPgishauser?: Maybe<PgishauserEntityResponse>;
  createPgishauserpend?: Maybe<PgishauserpendEntityResponse>;
  createPledge?: Maybe<PledgeEntityResponse>;
  createPlugin?: Maybe<PluginEntityResponse>;
  createPluginInstall?: Maybe<PluginInstallEntityResponse>;
  createPluginRecord?: Maybe<PluginRecordEntityResponse>;
  createPmash?: Maybe<PmashEntityResponse>;
  createPosition?: Maybe<PositionEntityResponse>;
  createPricePoint?: Maybe<PricePointEntityResponse>;
  createProductOption?: Maybe<ProductOptionEntityResponse>;
  createProductOptionLocalization?: Maybe<ProductOptionEntityResponse>;
  createProductVariant?: Maybe<ProductVariantEntityResponse>;
  createProject?: Maybe<ProjectEntityResponse>;
  createProjectLocalization?: Maybe<ProjectEntityResponse>;
  createProjectPlanBoard?: Maybe<ProjectPlanBoardEntityResponse>;
  createProjectPlanItem?: Maybe<ProjectPlanItemEntityResponse>;
  createProjectRepo?: Maybe<ProjectRepoEntityResponse>;
  createPromotion?: Maybe<PromotionEntityResponse>;
  createProviderProfile?: Maybe<ProviderProfileEntityResponse>;
  createRatson?: Maybe<RatsonEntityResponse>;
  createRatsonLocalization?: Maybe<RatsonEntityResponse>;
  createRatsonMatchJob?: Maybe<RatsonMatchJobEntityResponse>;
  createRatsonProposal?: Maybe<RatsonProposalEntityResponse>;
  createRatsonShare?: Maybe<RatsonShareEntityResponse>;
  createResourceBooking?: Maybe<ResourceBookingEntityResponse>;
  createRichtext?: Maybe<RichtextEntityResponse>;
  createRichtextLocalization?: Maybe<RichtextEntityResponse>;
  createRikmaEvent?: Maybe<RikmaEventEntityResponse>;
  createRikmaStake?: Maybe<RikmaStakeEntityResponse>;
  createRikmash?: Maybe<RikmashEntityResponse>;
  createRosterPeriod?: Maybe<RosterPeriodEntityResponse>;
  createSale?: Maybe<SaleEntityResponse>;
  createSealedEnvelope?: Maybe<SealedEnvelopeEntityResponse>;
  createSeeder?: Maybe<SeederEntityResponse>;
  createSheirut?: Maybe<SheirutEntityResponse>;
  createSheirutFulfillment?: Maybe<SheirutFulfillmentEntityResponse>;
  createSheirutLocalization?: Maybe<SheirutEntityResponse>;
  createSheirutnego?: Maybe<SheirutnegoEntityResponse>;
  createSheirutpend?: Maybe<SheirutpendEntityResponse>;
  createSheirutpendLocalization?: Maybe<SheirutpendEntityResponse>;
  createShift?: Maybe<ShiftEntityResponse>;
  createShiftAssignment?: Maybe<ShiftAssignmentEntityResponse>;
  createShiftAvailability?: Maybe<ShiftAvailabilityEntityResponse>;
  createShiftPlan?: Maybe<ShiftPlanEntityResponse>;
  createSidur?: Maybe<SidurEntityResponse>;
  createSiteReport?: Maybe<SiteReportEntityResponse>;
  createSiteShareContribution?: Maybe<SiteShareContributionEntityResponse>;
  createSkill?: Maybe<SkillEntityResponse>;
  createSkillLocalization?: Maybe<SkillEntityResponse>;
  createSolution?: Maybe<SolutionEntityResponse>;
  createSp?: Maybe<SpEntityResponse>;
  createSpLocalization?: Maybe<SpEntityResponse>;
  createSpaceDoc?: Maybe<SpaceDocEntityResponse>;
  createStipendPayment?: Maybe<StipendPaymentEntityResponse>;
  createStipendPledge?: Maybe<StipendPledgeEntityResponse>;
  createStipendProgram?: Maybe<StipendProgramEntityResponse>;
  createTafkidim?: Maybe<TafkidimEntityResponse>;
  createTafkidimLocalization?: Maybe<TafkidimEntityResponse>;
  createTextTranslation?: Maybe<TextTranslationEntityResponse>;
  createTikunolam?: Maybe<TikunolamEntityResponse>;
  createTikunolamLocalization?: Maybe<TikunolamEntityResponse>;
  createTimegrama?: Maybe<TimegramaEntityResponse>;
  createTimer?: Maybe<TimerEntityResponse>;
  createTimerLocalization?: Maybe<TimerEntityResponse>;
  createTosplit?: Maybe<TosplitEntityResponse>;
  createTosplitLocalization?: Maybe<TosplitEntityResponse>;
  createTranslate?: Maybe<TranslateEntityResponse>;
  createUploadFile?: Maybe<UploadFileEntityResponse>;
  createUploadFolder?: Maybe<UploadFolderEntityResponse>;
  createUserKey?: Maybe<UserKeyEntityResponse>;
  /** Create a new role */
  createUsersPermissionsRole?: Maybe<UsersPermissionsCreateRolePayload>;
  /** Create a new user */
  createUsersPermissionsUser: UsersPermissionsUserEntityResponse;
  createVallue?: Maybe<VallueEntityResponse>;
  createVallueLocalization?: Maybe<VallueEntityResponse>;
  createVote?: Maybe<VoteEntityResponse>;
  createWant?: Maybe<WantEntityResponse>;
  createWantLocalization?: Maybe<WantEntityResponse>;
  createWelcomTop?: Maybe<WelcomTopEntityResponse>;
  createWhatandwhyLocalization?: Maybe<WhatandwhyEntityResponse>;
  createWorkWay?: Maybe<WorkWayEntityResponse>;
  createWorkWayLocalization?: Maybe<WorkWayEntityResponse>;
  createYat?: Maybe<YatEntityResponse>;
  createZohar?: Maybe<ZoharEntityResponse>;
  deleteAct?: Maybe<ActEntityResponse>;
  deleteActt?: Maybe<ActtEntityResponse>;
  deleteAiKey?: Maybe<AiKeyEntityResponse>;
  deleteAmanaAnswer?: Maybe<AmanaAnswerEntityResponse>;
  deleteAmanaIntention?: Maybe<AmanaIntentionEntityResponse>;
  deleteAmanaProposal?: Maybe<AmanaProposalEntityResponse>;
  deleteAmanaSaying?: Maybe<AmanaSayingEntityResponse>;
  deleteAmanaSignature?: Maybe<AmanaSignatureEntityResponse>;
  deleteAmanaText?: Maybe<AmanaTextEntityResponse>;
  deleteAmanaVersion?: Maybe<AmanaVersionEntityResponse>;
  deleteApiKey?: Maybe<ApiKeyEntityResponse>;
  deleteArgument?: Maybe<ArgumentEntityResponse>;
  deleteAsk?: Maybe<AskEntityResponse>;
  deleteAskm?: Maybe<AskmEntityResponse>;
  deleteAskwant?: Maybe<AskwantEntityResponse>;
  deleteAssistantSession?: Maybe<AssistantSessionEntityResponse>;
  deleteBakasha?: Maybe<BakashaEntityResponse>;
  deleteCategory?: Maybe<CategoryEntityResponse>;
  deleteChezin?: Maybe<ChezinEntityResponse>;
  deleteClause?: Maybe<ClauseEntityResponse>;
  deleteConsentEvent?: Maybe<ConsentEventEntityResponse>;
  deleteContentReport?: Maybe<ContentReportEntityResponse>;
  deleteConventionText?: Maybe<ConventionTextEntityResponse>;
  deleteCuntry?: Maybe<CuntryEntityResponse>;
  deleteDea?: Maybe<DeaEntityResponse>;
  deleteDeal?: Maybe<DealEntityResponse>;
  deleteDecision?: Maybe<DecisionEntityResponse>;
  deleteDeffinition?: Maybe<DeffinitionEntityResponse>;
  deleteDemoRequest?: Maybe<DemoRequestEntityResponse>;
  deleteDiscoveryPref?: Maybe<DiscoveryPrefEntityResponse>;
  deleteEventRegistration?: Maybe<EventRegistrationEntityResponse>;
  deleteFiltertag?: Maybe<FiltertagEntityResponse>;
  deleteFiniapruval?: Maybe<FiniapruvalEntityResponse>;
  deleteFinnishedMission?: Maybe<FinnishedMissionEntityResponse>;
  deleteForum?: Maybe<ForumEntityResponse>;
  deleteForumLastSeen?: Maybe<ForumLastSeenEntityResponse>;
  deleteFulfillmentStep?: Maybe<FulfillmentStepEntityResponse>;
  deleteFxRate?: Maybe<FxRateEntityResponse>;
  deleteGrowthProspect?: Maybe<GrowthProspectEntityResponse>;
  deleteHaamada?: Maybe<HaamadaEntityResponse>;
  deleteHaamadapruv?: Maybe<HaamadapruvEntityResponse>;
  deleteHaluka?: Maybe<HalukaEntityResponse>;
  deleteHatzaa?: Maybe<HatzaaEntityResponse>;
  deleteHazbaah?: Maybe<HazbaahEntityResponse>;
  deleteIssue?: Maybe<IssueEntityResponse>;
  deleteLead?: Maybe<LeadEntityResponse>;
  deleteLeadActivity?: Maybe<LeadActivityEntityResponse>;
  deleteMaagad?: Maybe<MaagadEntityResponse>;
  deleteMaagadMember?: Maybe<MaagadMemberEntityResponse>;
  deleteMaagadOffer?: Maybe<MaagadOfferEntityResponse>;
  deleteMaap?: Maybe<MaapEntityResponse>;
  deleteMachshir?: Maybe<MachshirEntityResponse>;
  deleteMashaabim?: Maybe<MashaabimEntityResponse>;
  deleteMashabetahalich?: Maybe<MashabetahalichEntityResponse>;
  deleteMatanot?: Maybe<MatanotEntityResponse>;
  deleteMatanotRecipeMission?: Maybe<MatanotRecipeMissionEntityResponse>;
  deleteMatanotRecipeResource?: Maybe<MatanotRecipeResourceEntityResponse>;
  deleteMatanotpend?: Maybe<MatanotpendEntityResponse>;
  deleteMatbea?: Maybe<MatbeaEntityResponse>;
  deleteMatchSuggestion?: Maybe<MatchSuggestionEntityResponse>;
  deleteMesimabetahalich?: Maybe<MesimabetahalichEntityResponse>;
  deleteMessage?: Maybe<MessageEntityResponse>;
  deleteMission?: Maybe<MissionEntityResponse>;
  deleteMissionOffer?: Maybe<MissionOfferEntityResponse>;
  deleteMode?: Maybe<ModeEntityResponse>;
  deleteMonter?: Maybe<MonterEntityResponse>;
  deleteNego?: Maybe<NegoEntityResponse>;
  deleteNegoMash?: Maybe<NegoMashEntityResponse>;
  deleteNegopendmission?: Maybe<NegopendmissionEntityResponse>;
  deleteNegotiation?: Maybe<NegotiationEntityResponse>;
  deleteNoticeDismissal?: Maybe<NoticeDismissalEntityResponse>;
  deleteNoticePref?: Maybe<NoticePrefEntityResponse>;
  deleteOpenMashaabim?: Maybe<OpenMashaabimEntityResponse>;
  deleteOpenMission?: Maybe<OpenMissionEntityResponse>;
  deleteOpportunity?: Maybe<OpportunityEntityResponse>;
  deleteOrder?: Maybe<OrderEntityResponse>;
  deleteOrderLine?: Maybe<OrderLineEntityResponse>;
  deleteOutreach?: Maybe<OutreachEntityResponse>;
  deletePartof?: Maybe<PartofEntityResponse>;
  deletePendm?: Maybe<PendmEntityResponse>;
  deletePgisha?: Maybe<PgishaEntityResponse>;
  deletePgishauser?: Maybe<PgishauserEntityResponse>;
  deletePgishauserpend?: Maybe<PgishauserpendEntityResponse>;
  deletePledge?: Maybe<PledgeEntityResponse>;
  deletePlugin?: Maybe<PluginEntityResponse>;
  deletePluginInstall?: Maybe<PluginInstallEntityResponse>;
  deletePluginRecord?: Maybe<PluginRecordEntityResponse>;
  deletePmash?: Maybe<PmashEntityResponse>;
  deletePosition?: Maybe<PositionEntityResponse>;
  deletePricePoint?: Maybe<PricePointEntityResponse>;
  deleteProductOption?: Maybe<ProductOptionEntityResponse>;
  deleteProductVariant?: Maybe<ProductVariantEntityResponse>;
  deleteProject?: Maybe<ProjectEntityResponse>;
  deleteProjectPlanBoard?: Maybe<ProjectPlanBoardEntityResponse>;
  deleteProjectPlanItem?: Maybe<ProjectPlanItemEntityResponse>;
  deleteProjectRepo?: Maybe<ProjectRepoEntityResponse>;
  deletePromotion?: Maybe<PromotionEntityResponse>;
  deleteProviderProfile?: Maybe<ProviderProfileEntityResponse>;
  deleteRatson?: Maybe<RatsonEntityResponse>;
  deleteRatsonMatchJob?: Maybe<RatsonMatchJobEntityResponse>;
  deleteRatsonProposal?: Maybe<RatsonProposalEntityResponse>;
  deleteRatsonShare?: Maybe<RatsonShareEntityResponse>;
  deleteResourceBooking?: Maybe<ResourceBookingEntityResponse>;
  deleteRichtext?: Maybe<RichtextEntityResponse>;
  deleteRikmaEvent?: Maybe<RikmaEventEntityResponse>;
  deleteRikmaStake?: Maybe<RikmaStakeEntityResponse>;
  deleteRikmash?: Maybe<RikmashEntityResponse>;
  deleteRosterPeriod?: Maybe<RosterPeriodEntityResponse>;
  deleteSale?: Maybe<SaleEntityResponse>;
  deleteSealedEnvelope?: Maybe<SealedEnvelopeEntityResponse>;
  deleteSeeder?: Maybe<SeederEntityResponse>;
  deleteSheirut?: Maybe<SheirutEntityResponse>;
  deleteSheirutFulfillment?: Maybe<SheirutFulfillmentEntityResponse>;
  deleteSheirutnego?: Maybe<SheirutnegoEntityResponse>;
  deleteSheirutpend?: Maybe<SheirutpendEntityResponse>;
  deleteShift?: Maybe<ShiftEntityResponse>;
  deleteShiftAssignment?: Maybe<ShiftAssignmentEntityResponse>;
  deleteShiftAvailability?: Maybe<ShiftAvailabilityEntityResponse>;
  deleteShiftPlan?: Maybe<ShiftPlanEntityResponse>;
  deleteSidur?: Maybe<SidurEntityResponse>;
  deleteSiteReport?: Maybe<SiteReportEntityResponse>;
  deleteSiteShareContribution?: Maybe<SiteShareContributionEntityResponse>;
  deleteSkill?: Maybe<SkillEntityResponse>;
  deleteSolution?: Maybe<SolutionEntityResponse>;
  deleteSp?: Maybe<SpEntityResponse>;
  deleteSpaceDoc?: Maybe<SpaceDocEntityResponse>;
  deleteStipendPayment?: Maybe<StipendPaymentEntityResponse>;
  deleteStipendPledge?: Maybe<StipendPledgeEntityResponse>;
  deleteStipendProgram?: Maybe<StipendProgramEntityResponse>;
  deleteTafkidim?: Maybe<TafkidimEntityResponse>;
  deleteTextTranslation?: Maybe<TextTranslationEntityResponse>;
  deleteTikunolam?: Maybe<TikunolamEntityResponse>;
  deleteTimegrama?: Maybe<TimegramaEntityResponse>;
  deleteTimer?: Maybe<TimerEntityResponse>;
  deleteTosplit?: Maybe<TosplitEntityResponse>;
  deleteTranslate?: Maybe<TranslateEntityResponse>;
  deleteUploadFile?: Maybe<UploadFileEntityResponse>;
  deleteUploadFolder?: Maybe<UploadFolderEntityResponse>;
  deleteUserKey?: Maybe<UserKeyEntityResponse>;
  /** Delete an existing role */
  deleteUsersPermissionsRole?: Maybe<UsersPermissionsDeleteRolePayload>;
  /** Delete an existing user */
  deleteUsersPermissionsUser: UsersPermissionsUserEntityResponse;
  deleteVallue?: Maybe<VallueEntityResponse>;
  deleteVote?: Maybe<VoteEntityResponse>;
  deleteWant?: Maybe<WantEntityResponse>;
  deleteWelcomTop?: Maybe<WelcomTopEntityResponse>;
  deleteWhatandwhy?: Maybe<WhatandwhyEntityResponse>;
  deleteWorkWay?: Maybe<WorkWayEntityResponse>;
  deleteYat?: Maybe<YatEntityResponse>;
  deleteZohar?: Maybe<ZoharEntityResponse>;
  /** Confirm an email users email address */
  emailConfirmation?: Maybe<UsersPermissionsLoginPayload>;
  /** Request a reset password token */
  forgotPassword?: Maybe<UsersPermissionsPasswordPayload>;
  login: UsersPermissionsLoginPayload;
  multipleUpload: Array<Maybe<UploadFileEntityResponse>>;
  /** Register a user */
  register: UsersPermissionsLoginPayload;
  removeFile?: Maybe<UploadFileEntityResponse>;
  /** Reset user password. Confirm with a code (resetToken from forgotPassword) */
  resetPassword?: Maybe<UsersPermissionsLoginPayload>;
  updateAct?: Maybe<ActEntityResponse>;
  updateActt?: Maybe<ActtEntityResponse>;
  updateAiKey?: Maybe<AiKeyEntityResponse>;
  updateAmanaAnswer?: Maybe<AmanaAnswerEntityResponse>;
  updateAmanaIntention?: Maybe<AmanaIntentionEntityResponse>;
  updateAmanaProposal?: Maybe<AmanaProposalEntityResponse>;
  updateAmanaSaying?: Maybe<AmanaSayingEntityResponse>;
  updateAmanaSignature?: Maybe<AmanaSignatureEntityResponse>;
  updateAmanaText?: Maybe<AmanaTextEntityResponse>;
  updateAmanaVersion?: Maybe<AmanaVersionEntityResponse>;
  updateApiKey?: Maybe<ApiKeyEntityResponse>;
  updateArgument?: Maybe<ArgumentEntityResponse>;
  updateAsk?: Maybe<AskEntityResponse>;
  updateAskm?: Maybe<AskmEntityResponse>;
  updateAskwant?: Maybe<AskwantEntityResponse>;
  updateAssistantSession?: Maybe<AssistantSessionEntityResponse>;
  updateBakasha?: Maybe<BakashaEntityResponse>;
  updateCategory?: Maybe<CategoryEntityResponse>;
  updateChezin?: Maybe<ChezinEntityResponse>;
  updateClause?: Maybe<ClauseEntityResponse>;
  updateConsentEvent?: Maybe<ConsentEventEntityResponse>;
  updateContentReport?: Maybe<ContentReportEntityResponse>;
  updateConventionText?: Maybe<ConventionTextEntityResponse>;
  updateCuntry?: Maybe<CuntryEntityResponse>;
  updateDea?: Maybe<DeaEntityResponse>;
  updateDeal?: Maybe<DealEntityResponse>;
  updateDecision?: Maybe<DecisionEntityResponse>;
  updateDeffinition?: Maybe<DeffinitionEntityResponse>;
  updateDemoRequest?: Maybe<DemoRequestEntityResponse>;
  updateDiscoveryPref?: Maybe<DiscoveryPrefEntityResponse>;
  updateEventRegistration?: Maybe<EventRegistrationEntityResponse>;
  updateFileInfo: UploadFileEntityResponse;
  updateFiltertag?: Maybe<FiltertagEntityResponse>;
  updateFiniapruval?: Maybe<FiniapruvalEntityResponse>;
  updateFinnishedMission?: Maybe<FinnishedMissionEntityResponse>;
  updateForum?: Maybe<ForumEntityResponse>;
  updateForumLastSeen?: Maybe<ForumLastSeenEntityResponse>;
  updateFulfillmentStep?: Maybe<FulfillmentStepEntityResponse>;
  updateFxRate?: Maybe<FxRateEntityResponse>;
  updateGrowthProspect?: Maybe<GrowthProspectEntityResponse>;
  updateHaamada?: Maybe<HaamadaEntityResponse>;
  updateHaamadapruv?: Maybe<HaamadapruvEntityResponse>;
  updateHaluka?: Maybe<HalukaEntityResponse>;
  updateHatzaa?: Maybe<HatzaaEntityResponse>;
  updateHazbaah?: Maybe<HazbaahEntityResponse>;
  updateIssue?: Maybe<IssueEntityResponse>;
  updateLead?: Maybe<LeadEntityResponse>;
  updateLeadActivity?: Maybe<LeadActivityEntityResponse>;
  updateMaagad?: Maybe<MaagadEntityResponse>;
  updateMaagadMember?: Maybe<MaagadMemberEntityResponse>;
  updateMaagadOffer?: Maybe<MaagadOfferEntityResponse>;
  updateMaap?: Maybe<MaapEntityResponse>;
  updateMachshir?: Maybe<MachshirEntityResponse>;
  updateMashaabim?: Maybe<MashaabimEntityResponse>;
  updateMashabetahalich?: Maybe<MashabetahalichEntityResponse>;
  updateMatanot?: Maybe<MatanotEntityResponse>;
  updateMatanotRecipeMission?: Maybe<MatanotRecipeMissionEntityResponse>;
  updateMatanotRecipeResource?: Maybe<MatanotRecipeResourceEntityResponse>;
  updateMatanotpend?: Maybe<MatanotpendEntityResponse>;
  updateMatbea?: Maybe<MatbeaEntityResponse>;
  updateMatchSuggestion?: Maybe<MatchSuggestionEntityResponse>;
  updateMesimabetahalich?: Maybe<MesimabetahalichEntityResponse>;
  updateMessage?: Maybe<MessageEntityResponse>;
  updateMission?: Maybe<MissionEntityResponse>;
  updateMissionOffer?: Maybe<MissionOfferEntityResponse>;
  updateMode?: Maybe<ModeEntityResponse>;
  updateMonter?: Maybe<MonterEntityResponse>;
  updateNego?: Maybe<NegoEntityResponse>;
  updateNegoMash?: Maybe<NegoMashEntityResponse>;
  updateNegopendmission?: Maybe<NegopendmissionEntityResponse>;
  updateNegotiation?: Maybe<NegotiationEntityResponse>;
  updateNoticeDismissal?: Maybe<NoticeDismissalEntityResponse>;
  updateNoticePref?: Maybe<NoticePrefEntityResponse>;
  updateOpenMashaabim?: Maybe<OpenMashaabimEntityResponse>;
  updateOpenMission?: Maybe<OpenMissionEntityResponse>;
  updateOpportunity?: Maybe<OpportunityEntityResponse>;
  updateOrder?: Maybe<OrderEntityResponse>;
  updateOrderLine?: Maybe<OrderLineEntityResponse>;
  updateOutreach?: Maybe<OutreachEntityResponse>;
  updatePartof?: Maybe<PartofEntityResponse>;
  updatePendm?: Maybe<PendmEntityResponse>;
  updatePgisha?: Maybe<PgishaEntityResponse>;
  updatePgishauser?: Maybe<PgishauserEntityResponse>;
  updatePgishauserpend?: Maybe<PgishauserpendEntityResponse>;
  updatePledge?: Maybe<PledgeEntityResponse>;
  updatePlugin?: Maybe<PluginEntityResponse>;
  updatePluginInstall?: Maybe<PluginInstallEntityResponse>;
  updatePluginRecord?: Maybe<PluginRecordEntityResponse>;
  updatePmash?: Maybe<PmashEntityResponse>;
  updatePosition?: Maybe<PositionEntityResponse>;
  updatePricePoint?: Maybe<PricePointEntityResponse>;
  updateProductOption?: Maybe<ProductOptionEntityResponse>;
  updateProductVariant?: Maybe<ProductVariantEntityResponse>;
  updateProject?: Maybe<ProjectEntityResponse>;
  updateProjectPlanBoard?: Maybe<ProjectPlanBoardEntityResponse>;
  updateProjectPlanItem?: Maybe<ProjectPlanItemEntityResponse>;
  updateProjectRepo?: Maybe<ProjectRepoEntityResponse>;
  updatePromotion?: Maybe<PromotionEntityResponse>;
  updateProviderProfile?: Maybe<ProviderProfileEntityResponse>;
  updateRatson?: Maybe<RatsonEntityResponse>;
  updateRatsonMatchJob?: Maybe<RatsonMatchJobEntityResponse>;
  updateRatsonProposal?: Maybe<RatsonProposalEntityResponse>;
  updateRatsonShare?: Maybe<RatsonShareEntityResponse>;
  updateResourceBooking?: Maybe<ResourceBookingEntityResponse>;
  updateRichtext?: Maybe<RichtextEntityResponse>;
  updateRikmaEvent?: Maybe<RikmaEventEntityResponse>;
  updateRikmaStake?: Maybe<RikmaStakeEntityResponse>;
  updateRikmash?: Maybe<RikmashEntityResponse>;
  updateRosterPeriod?: Maybe<RosterPeriodEntityResponse>;
  updateSale?: Maybe<SaleEntityResponse>;
  updateSealedEnvelope?: Maybe<SealedEnvelopeEntityResponse>;
  updateSeeder?: Maybe<SeederEntityResponse>;
  updateSheirut?: Maybe<SheirutEntityResponse>;
  updateSheirutFulfillment?: Maybe<SheirutFulfillmentEntityResponse>;
  updateSheirutnego?: Maybe<SheirutnegoEntityResponse>;
  updateSheirutpend?: Maybe<SheirutpendEntityResponse>;
  updateShift?: Maybe<ShiftEntityResponse>;
  updateShiftAssignment?: Maybe<ShiftAssignmentEntityResponse>;
  updateShiftAvailability?: Maybe<ShiftAvailabilityEntityResponse>;
  updateShiftPlan?: Maybe<ShiftPlanEntityResponse>;
  updateSidur?: Maybe<SidurEntityResponse>;
  updateSiteReport?: Maybe<SiteReportEntityResponse>;
  updateSiteShareContribution?: Maybe<SiteShareContributionEntityResponse>;
  updateSkill?: Maybe<SkillEntityResponse>;
  updateSolution?: Maybe<SolutionEntityResponse>;
  updateSp?: Maybe<SpEntityResponse>;
  updateSpaceDoc?: Maybe<SpaceDocEntityResponse>;
  updateStipendPayment?: Maybe<StipendPaymentEntityResponse>;
  updateStipendPledge?: Maybe<StipendPledgeEntityResponse>;
  updateStipendProgram?: Maybe<StipendProgramEntityResponse>;
  updateTafkidim?: Maybe<TafkidimEntityResponse>;
  updateTextTranslation?: Maybe<TextTranslationEntityResponse>;
  updateTikunolam?: Maybe<TikunolamEntityResponse>;
  updateTimegrama?: Maybe<TimegramaEntityResponse>;
  updateTimer?: Maybe<TimerEntityResponse>;
  updateTosplit?: Maybe<TosplitEntityResponse>;
  updateTranslate?: Maybe<TranslateEntityResponse>;
  updateUploadFile?: Maybe<UploadFileEntityResponse>;
  updateUploadFolder?: Maybe<UploadFolderEntityResponse>;
  updateUserKey?: Maybe<UserKeyEntityResponse>;
  /** Update an existing role */
  updateUsersPermissionsRole?: Maybe<UsersPermissionsUpdateRolePayload>;
  /** Update an existing user */
  updateUsersPermissionsUser: UsersPermissionsUserEntityResponse;
  updateVallue?: Maybe<VallueEntityResponse>;
  updateVote?: Maybe<VoteEntityResponse>;
  updateWant?: Maybe<WantEntityResponse>;
  updateWelcomTop?: Maybe<WelcomTopEntityResponse>;
  updateWhatandwhy?: Maybe<WhatandwhyEntityResponse>;
  updateWorkWay?: Maybe<WorkWayEntityResponse>;
  updateYat?: Maybe<YatEntityResponse>;
  updateZohar?: Maybe<ZoharEntityResponse>;
  upload: UploadFileEntityResponse;
};


export type MutationChangePasswordArgs = {
  currentPassword: Scalars['String']['input'];
  password: Scalars['String']['input'];
  passwordConfirmation: Scalars['String']['input'];
};


export type MutationCreateActArgs = {
  data: ActInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateActLocalizationArgs = {
  data?: InputMaybe<ActInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateActtArgs = {
  data: ActtInput;
};


export type MutationCreateAiKeyArgs = {
  data: AiKeyInput;
};


export type MutationCreateAmanaAnswerArgs = {
  data: AmanaAnswerInput;
};


export type MutationCreateAmanaIntentionArgs = {
  data: AmanaIntentionInput;
};


export type MutationCreateAmanaProposalArgs = {
  data: AmanaProposalInput;
};


export type MutationCreateAmanaSayingArgs = {
  data: AmanaSayingInput;
};


export type MutationCreateAmanaSignatureArgs = {
  data: AmanaSignatureInput;
};


export type MutationCreateAmanaTextArgs = {
  data: AmanaTextInput;
};


export type MutationCreateAmanaVersionArgs = {
  data: AmanaVersionInput;
};


export type MutationCreateApiKeyArgs = {
  data: ApiKeyInput;
};


export type MutationCreateArgumentArgs = {
  data: ArgumentInput;
};


export type MutationCreateAskArgs = {
  data: AskInput;
};


export type MutationCreateAskmArgs = {
  data: AskmInput;
};


export type MutationCreateAskwantArgs = {
  data: AskwantInput;
};


export type MutationCreateAssistantSessionArgs = {
  data: AssistantSessionInput;
};


export type MutationCreateBakashaArgs = {
  data: BakashaInput;
};


export type MutationCreateCategoryArgs = {
  data: CategoryInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateCategoryLocalizationArgs = {
  data?: InputMaybe<CategoryInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateChezinArgs = {
  data: ChezinInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateChezinLocalizationArgs = {
  data?: InputMaybe<ChezinInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateClauseArgs = {
  data: ClauseInput;
};


export type MutationCreateConsentEventArgs = {
  data: ConsentEventInput;
};


export type MutationCreateContentReportArgs = {
  data: ContentReportInput;
};


export type MutationCreateConventionTextArgs = {
  data: ConventionTextInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateConventionTextLocalizationArgs = {
  data?: InputMaybe<ConventionTextInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateCuntryArgs = {
  data: CuntryInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateCuntryLocalizationArgs = {
  data?: InputMaybe<CuntryInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateDeaArgs = {
  data: DeaInput;
};


export type MutationCreateDealArgs = {
  data: DealInput;
};


export type MutationCreateDecisionArgs = {
  data: DecisionInput;
};


export type MutationCreateDeffinitionArgs = {
  data: DeffinitionInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateDeffinitionLocalizationArgs = {
  data?: InputMaybe<DeffinitionInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateDemoRequestArgs = {
  data: DemoRequestInput;
};


export type MutationCreateDiscoveryPrefArgs = {
  data: DiscoveryPrefInput;
};


export type MutationCreateEventRegistrationArgs = {
  data: EventRegistrationInput;
};


export type MutationCreateFiltertagArgs = {
  data: FiltertagInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateFiltertagLocalizationArgs = {
  data?: InputMaybe<FiltertagInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateFiniapruvalArgs = {
  data: FiniapruvalInput;
};


export type MutationCreateFinnishedMissionArgs = {
  data: FinnishedMissionInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateFinnishedMissionLocalizationArgs = {
  data?: InputMaybe<FinnishedMissionInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateForumArgs = {
  data: ForumInput;
};


export type MutationCreateForumLastSeenArgs = {
  data: ForumLastSeenInput;
};


export type MutationCreateFulfillmentStepArgs = {
  data: FulfillmentStepInput;
};


export type MutationCreateFxRateArgs = {
  data: FxRateInput;
};


export type MutationCreateGrowthProspectArgs = {
  data: GrowthProspectInput;
};


export type MutationCreateHaamadaArgs = {
  data: HaamadaInput;
};


export type MutationCreateHaamadapruvArgs = {
  data: HaamadapruvInput;
};


export type MutationCreateHalukaArgs = {
  data: HalukaInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateHalukaLocalizationArgs = {
  data?: InputMaybe<HalukaInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateHatzaaArgs = {
  data: HatzaaInput;
};


export type MutationCreateHazbaahArgs = {
  data: HazbaahInput;
};


export type MutationCreateIssueArgs = {
  data: IssueInput;
};


export type MutationCreateLeadArgs = {
  data: LeadInput;
};


export type MutationCreateLeadActivityArgs = {
  data: LeadActivityInput;
};


export type MutationCreateMaagadArgs = {
  data: MaagadInput;
};


export type MutationCreateMaagadMemberArgs = {
  data: MaagadMemberInput;
};


export type MutationCreateMaagadOfferArgs = {
  data: MaagadOfferInput;
};


export type MutationCreateMaapArgs = {
  data: MaapInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateMaapLocalizationArgs = {
  data?: InputMaybe<MaapInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateMachshirArgs = {
  data: MachshirInput;
};


export type MutationCreateMashaabimArgs = {
  data: MashaabimInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateMashaabimLocalizationArgs = {
  data?: InputMaybe<MashaabimInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateMashabetahalichArgs = {
  data: MashabetahalichInput;
};


export type MutationCreateMatanotArgs = {
  data: MatanotInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateMatanotLocalizationArgs = {
  data?: InputMaybe<MatanotInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateMatanotRecipeMissionArgs = {
  data: MatanotRecipeMissionInput;
};


export type MutationCreateMatanotRecipeResourceArgs = {
  data: MatanotRecipeResourceInput;
};


export type MutationCreateMatanotpendArgs = {
  data: MatanotpendInput;
};


export type MutationCreateMatbeaArgs = {
  data: MatbeaInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateMatbeaLocalizationArgs = {
  data?: InputMaybe<MatbeaInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateMatchSuggestionArgs = {
  data: MatchSuggestionInput;
};


export type MutationCreateMesimabetahalichArgs = {
  data: MesimabetahalichInput;
};


export type MutationCreateMessageArgs = {
  data: MessageInput;
};


export type MutationCreateMissionArgs = {
  data: MissionInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateMissionLocalizationArgs = {
  data?: InputMaybe<MissionInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateMissionOfferArgs = {
  data: MissionOfferInput;
};


export type MutationCreateModeArgs = {
  data: ModeInput;
};


export type MutationCreateMonterArgs = {
  data: MonterInput;
};


export type MutationCreateNegoArgs = {
  data: NegoInput;
};


export type MutationCreateNegoMashArgs = {
  data: NegoMashInput;
};


export type MutationCreateNegopendmissionArgs = {
  data: NegopendmissionInput;
};


export type MutationCreateNegotiationArgs = {
  data: NegotiationInput;
};


export type MutationCreateNoticeDismissalArgs = {
  data: NoticeDismissalInput;
};


export type MutationCreateNoticePrefArgs = {
  data: NoticePrefInput;
};


export type MutationCreateOpenMashaabimArgs = {
  data: OpenMashaabimInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateOpenMashaabimLocalizationArgs = {
  data?: InputMaybe<OpenMashaabimInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateOpenMissionArgs = {
  data: OpenMissionInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateOpenMissionLocalizationArgs = {
  data?: InputMaybe<OpenMissionInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateOpportunityArgs = {
  data: OpportunityInput;
};


export type MutationCreateOrderArgs = {
  data: OrderInput;
};


export type MutationCreateOrderLineArgs = {
  data: OrderLineInput;
};


export type MutationCreateOutreachArgs = {
  data: OutreachInput;
};


export type MutationCreatePartofArgs = {
  data: PartofInput;
};


export type MutationCreatePendmArgs = {
  data: PendmInput;
};


export type MutationCreatePgishaArgs = {
  data: PgishaInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreatePgishaLocalizationArgs = {
  data?: InputMaybe<PgishaInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreatePgishauserArgs = {
  data: PgishauserInput;
};


export type MutationCreatePgishauserpendArgs = {
  data: PgishauserpendInput;
};


export type MutationCreatePledgeArgs = {
  data: PledgeInput;
};


export type MutationCreatePluginArgs = {
  data: PluginInput;
};


export type MutationCreatePluginInstallArgs = {
  data: PluginInstallInput;
};


export type MutationCreatePluginRecordArgs = {
  data: PluginRecordInput;
};


export type MutationCreatePmashArgs = {
  data: PmashInput;
};


export type MutationCreatePositionArgs = {
  data: PositionInput;
};


export type MutationCreatePricePointArgs = {
  data: PricePointInput;
};


export type MutationCreateProductOptionArgs = {
  data: ProductOptionInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateProductOptionLocalizationArgs = {
  data?: InputMaybe<ProductOptionInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateProductVariantArgs = {
  data: ProductVariantInput;
};


export type MutationCreateProjectArgs = {
  data: ProjectInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateProjectLocalizationArgs = {
  data?: InputMaybe<ProjectInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateProjectPlanBoardArgs = {
  data: ProjectPlanBoardInput;
};


export type MutationCreateProjectPlanItemArgs = {
  data: ProjectPlanItemInput;
};


export type MutationCreateProjectRepoArgs = {
  data: ProjectRepoInput;
};


export type MutationCreatePromotionArgs = {
  data: PromotionInput;
};


export type MutationCreateProviderProfileArgs = {
  data: ProviderProfileInput;
};


export type MutationCreateRatsonArgs = {
  data: RatsonInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateRatsonLocalizationArgs = {
  data?: InputMaybe<RatsonInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateRatsonMatchJobArgs = {
  data: RatsonMatchJobInput;
};


export type MutationCreateRatsonProposalArgs = {
  data: RatsonProposalInput;
};


export type MutationCreateRatsonShareArgs = {
  data: RatsonShareInput;
};


export type MutationCreateResourceBookingArgs = {
  data: ResourceBookingInput;
};


export type MutationCreateRichtextArgs = {
  data: RichtextInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateRichtextLocalizationArgs = {
  data?: InputMaybe<RichtextInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateRikmaEventArgs = {
  data: RikmaEventInput;
};


export type MutationCreateRikmaStakeArgs = {
  data: RikmaStakeInput;
};


export type MutationCreateRikmashArgs = {
  data: RikmashInput;
};


export type MutationCreateRosterPeriodArgs = {
  data: RosterPeriodInput;
};


export type MutationCreateSaleArgs = {
  data: SaleInput;
};


export type MutationCreateSealedEnvelopeArgs = {
  data: SealedEnvelopeInput;
};


export type MutationCreateSeederArgs = {
  data: SeederInput;
};


export type MutationCreateSheirutArgs = {
  data: SheirutInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateSheirutFulfillmentArgs = {
  data: SheirutFulfillmentInput;
};


export type MutationCreateSheirutLocalizationArgs = {
  data?: InputMaybe<SheirutInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateSheirutnegoArgs = {
  data: SheirutnegoInput;
};


export type MutationCreateSheirutpendArgs = {
  data: SheirutpendInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateSheirutpendLocalizationArgs = {
  data?: InputMaybe<SheirutpendInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateShiftArgs = {
  data: ShiftInput;
};


export type MutationCreateShiftAssignmentArgs = {
  data: ShiftAssignmentInput;
};


export type MutationCreateShiftAvailabilityArgs = {
  data: ShiftAvailabilityInput;
};


export type MutationCreateShiftPlanArgs = {
  data: ShiftPlanInput;
};


export type MutationCreateSidurArgs = {
  data: SidurInput;
};


export type MutationCreateSiteReportArgs = {
  data: SiteReportInput;
};


export type MutationCreateSiteShareContributionArgs = {
  data: SiteShareContributionInput;
};


export type MutationCreateSkillArgs = {
  data: SkillInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateSkillLocalizationArgs = {
  data?: InputMaybe<SkillInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateSolutionArgs = {
  data: SolutionInput;
};


export type MutationCreateSpArgs = {
  data: SpInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateSpLocalizationArgs = {
  data?: InputMaybe<SpInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateSpaceDocArgs = {
  data: SpaceDocInput;
};


export type MutationCreateStipendPaymentArgs = {
  data: StipendPaymentInput;
};


export type MutationCreateStipendPledgeArgs = {
  data: StipendPledgeInput;
};


export type MutationCreateStipendProgramArgs = {
  data: StipendProgramInput;
};


export type MutationCreateTafkidimArgs = {
  data: TafkidimInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateTafkidimLocalizationArgs = {
  data?: InputMaybe<TafkidimInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateTextTranslationArgs = {
  data: TextTranslationInput;
};


export type MutationCreateTikunolamArgs = {
  data: TikunolamInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateTikunolamLocalizationArgs = {
  data?: InputMaybe<TikunolamInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateTimegramaArgs = {
  data: TimegramaInput;
};


export type MutationCreateTimerArgs = {
  data: TimerInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateTimerLocalizationArgs = {
  data?: InputMaybe<TimerInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateTosplitArgs = {
  data: TosplitInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateTosplitLocalizationArgs = {
  data?: InputMaybe<TosplitInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateTranslateArgs = {
  data: TranslateInput;
};


export type MutationCreateUploadFileArgs = {
  data: UploadFileInput;
};


export type MutationCreateUploadFolderArgs = {
  data: UploadFolderInput;
};


export type MutationCreateUserKeyArgs = {
  data: UserKeyInput;
};


export type MutationCreateUsersPermissionsRoleArgs = {
  data: UsersPermissionsRoleInput;
};


export type MutationCreateUsersPermissionsUserArgs = {
  data: UsersPermissionsUserInput;
};


export type MutationCreateVallueArgs = {
  data: VallueInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateVallueLocalizationArgs = {
  data?: InputMaybe<VallueInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateVoteArgs = {
  data: VoteInput;
};


export type MutationCreateWantArgs = {
  data: WantInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateWantLocalizationArgs = {
  data?: InputMaybe<WantInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateWelcomTopArgs = {
  data: WelcomTopInput;
};


export type MutationCreateWhatandwhyLocalizationArgs = {
  data?: InputMaybe<WhatandwhyInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateWorkWayArgs = {
  data: WorkWayInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateWorkWayLocalizationArgs = {
  data?: InputMaybe<WorkWayInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationCreateYatArgs = {
  data: YatInput;
};


export type MutationCreateZoharArgs = {
  data: ZoharInput;
};


export type MutationDeleteActArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteActtArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteAiKeyArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteAmanaAnswerArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteAmanaIntentionArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteAmanaProposalArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteAmanaSayingArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteAmanaSignatureArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteAmanaTextArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteAmanaVersionArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteApiKeyArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteArgumentArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteAskArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteAskmArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteAskwantArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteAssistantSessionArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteBakashaArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteCategoryArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteChezinArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteClauseArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteConsentEventArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteContentReportArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteConventionTextArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteCuntryArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteDeaArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteDealArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteDecisionArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteDeffinitionArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteDemoRequestArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteDiscoveryPrefArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteEventRegistrationArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteFiltertagArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteFiniapruvalArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteFinnishedMissionArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteForumArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteForumLastSeenArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteFulfillmentStepArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteFxRateArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteGrowthProspectArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteHaamadaArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteHaamadapruvArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteHalukaArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteHatzaaArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteHazbaahArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteIssueArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteLeadArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteLeadActivityArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteMaagadArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteMaagadMemberArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteMaagadOfferArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteMaapArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteMachshirArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteMashaabimArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteMashabetahalichArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteMatanotArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteMatanotRecipeMissionArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteMatanotRecipeResourceArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteMatanotpendArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteMatbeaArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteMatchSuggestionArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteMesimabetahalichArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteMessageArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteMissionArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteMissionOfferArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteModeArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteMonterArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteNegoArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteNegoMashArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteNegopendmissionArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteNegotiationArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteNoticeDismissalArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteNoticePrefArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteOpenMashaabimArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteOpenMissionArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteOpportunityArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteOrderArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteOrderLineArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteOutreachArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeletePartofArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeletePendmArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeletePgishaArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeletePgishauserArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeletePgishauserpendArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeletePledgeArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeletePluginArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeletePluginInstallArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeletePluginRecordArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeletePmashArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeletePositionArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeletePricePointArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteProductOptionArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteProductVariantArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteProjectArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteProjectPlanBoardArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteProjectPlanItemArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteProjectRepoArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeletePromotionArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteProviderProfileArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteRatsonArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteRatsonMatchJobArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteRatsonProposalArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteRatsonShareArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteResourceBookingArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteRichtextArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteRikmaEventArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteRikmaStakeArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteRikmashArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteRosterPeriodArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteSaleArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteSealedEnvelopeArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteSeederArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteSheirutArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteSheirutFulfillmentArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteSheirutnegoArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteSheirutpendArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteShiftArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteShiftAssignmentArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteShiftAvailabilityArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteShiftPlanArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteSidurArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteSiteReportArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteSiteShareContributionArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteSkillArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteSolutionArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteSpArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteSpaceDocArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteStipendPaymentArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteStipendPledgeArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteStipendProgramArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteTafkidimArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteTextTranslationArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteTikunolamArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteTimegramaArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteTimerArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteTosplitArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteTranslateArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteUploadFileArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteUploadFolderArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteUserKeyArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteUsersPermissionsRoleArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteUsersPermissionsUserArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteVallueArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteVoteArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteWantArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteWelcomTopArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteWhatandwhyArgs = {
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteWorkWayArgs = {
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationDeleteYatArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteZoharArgs = {
  id: Scalars['ID']['input'];
};


export type MutationEmailConfirmationArgs = {
  confirmation: Scalars['String']['input'];
};


export type MutationForgotPasswordArgs = {
  email: Scalars['String']['input'];
};


export type MutationLoginArgs = {
  input: UsersPermissionsLoginInput;
};


export type MutationMultipleUploadArgs = {
  field?: InputMaybe<Scalars['String']['input']>;
  files: Array<InputMaybe<Scalars['Upload']['input']>>;
  ref?: InputMaybe<Scalars['String']['input']>;
  refId?: InputMaybe<Scalars['ID']['input']>;
};


export type MutationRegisterArgs = {
  input: UsersPermissionsRegisterInput;
};


export type MutationRemoveFileArgs = {
  id: Scalars['ID']['input'];
};


export type MutationResetPasswordArgs = {
  code: Scalars['String']['input'];
  password: Scalars['String']['input'];
  passwordConfirmation: Scalars['String']['input'];
};


export type MutationUpdateActArgs = {
  data: ActInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateActtArgs = {
  data: ActtInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateAiKeyArgs = {
  data: AiKeyInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateAmanaAnswerArgs = {
  data: AmanaAnswerInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateAmanaIntentionArgs = {
  data: AmanaIntentionInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateAmanaProposalArgs = {
  data: AmanaProposalInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateAmanaSayingArgs = {
  data: AmanaSayingInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateAmanaSignatureArgs = {
  data: AmanaSignatureInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateAmanaTextArgs = {
  data: AmanaTextInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateAmanaVersionArgs = {
  data: AmanaVersionInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateApiKeyArgs = {
  data: ApiKeyInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateArgumentArgs = {
  data: ArgumentInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateAskArgs = {
  data: AskInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateAskmArgs = {
  data: AskmInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateAskwantArgs = {
  data: AskwantInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateAssistantSessionArgs = {
  data: AssistantSessionInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateBakashaArgs = {
  data: BakashaInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateCategoryArgs = {
  data: CategoryInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateChezinArgs = {
  data: ChezinInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateClauseArgs = {
  data: ClauseInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateConsentEventArgs = {
  data: ConsentEventInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateContentReportArgs = {
  data: ContentReportInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateConventionTextArgs = {
  data: ConventionTextInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateCuntryArgs = {
  data: CuntryInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateDeaArgs = {
  data: DeaInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateDealArgs = {
  data: DealInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateDecisionArgs = {
  data: DecisionInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateDeffinitionArgs = {
  data: DeffinitionInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateDemoRequestArgs = {
  data: DemoRequestInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateDiscoveryPrefArgs = {
  data: DiscoveryPrefInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateEventRegistrationArgs = {
  data: EventRegistrationInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateFileInfoArgs = {
  id: Scalars['ID']['input'];
  info?: InputMaybe<FileInfoInput>;
};


export type MutationUpdateFiltertagArgs = {
  data: FiltertagInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateFiniapruvalArgs = {
  data: FiniapruvalInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateFinnishedMissionArgs = {
  data: FinnishedMissionInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateForumArgs = {
  data: ForumInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateForumLastSeenArgs = {
  data: ForumLastSeenInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateFulfillmentStepArgs = {
  data: FulfillmentStepInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateFxRateArgs = {
  data: FxRateInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateGrowthProspectArgs = {
  data: GrowthProspectInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateHaamadaArgs = {
  data: HaamadaInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateHaamadapruvArgs = {
  data: HaamadapruvInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateHalukaArgs = {
  data: HalukaInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateHatzaaArgs = {
  data: HatzaaInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateHazbaahArgs = {
  data: HazbaahInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateIssueArgs = {
  data: IssueInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateLeadArgs = {
  data: LeadInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateLeadActivityArgs = {
  data: LeadActivityInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateMaagadArgs = {
  data: MaagadInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateMaagadMemberArgs = {
  data: MaagadMemberInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateMaagadOfferArgs = {
  data: MaagadOfferInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateMaapArgs = {
  data: MaapInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateMachshirArgs = {
  data: MachshirInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateMashaabimArgs = {
  data: MashaabimInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateMashabetahalichArgs = {
  data: MashabetahalichInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateMatanotArgs = {
  data: MatanotInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateMatanotRecipeMissionArgs = {
  data: MatanotRecipeMissionInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateMatanotRecipeResourceArgs = {
  data: MatanotRecipeResourceInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateMatanotpendArgs = {
  data: MatanotpendInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateMatbeaArgs = {
  data: MatbeaInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateMatchSuggestionArgs = {
  data: MatchSuggestionInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateMesimabetahalichArgs = {
  data: MesimabetahalichInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateMessageArgs = {
  data: MessageInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateMissionArgs = {
  data: MissionInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateMissionOfferArgs = {
  data: MissionOfferInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateModeArgs = {
  data: ModeInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateMonterArgs = {
  data: MonterInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateNegoArgs = {
  data: NegoInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateNegoMashArgs = {
  data: NegoMashInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateNegopendmissionArgs = {
  data: NegopendmissionInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateNegotiationArgs = {
  data: NegotiationInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateNoticeDismissalArgs = {
  data: NoticeDismissalInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateNoticePrefArgs = {
  data: NoticePrefInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateOpenMashaabimArgs = {
  data: OpenMashaabimInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateOpenMissionArgs = {
  data: OpenMissionInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateOpportunityArgs = {
  data: OpportunityInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateOrderArgs = {
  data: OrderInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateOrderLineArgs = {
  data: OrderLineInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateOutreachArgs = {
  data: OutreachInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdatePartofArgs = {
  data: PartofInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdatePendmArgs = {
  data: PendmInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdatePgishaArgs = {
  data: PgishaInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdatePgishauserArgs = {
  data: PgishauserInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdatePgishauserpendArgs = {
  data: PgishauserpendInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdatePledgeArgs = {
  data: PledgeInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdatePluginArgs = {
  data: PluginInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdatePluginInstallArgs = {
  data: PluginInstallInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdatePluginRecordArgs = {
  data: PluginRecordInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdatePmashArgs = {
  data: PmashInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdatePositionArgs = {
  data: PositionInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdatePricePointArgs = {
  data: PricePointInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateProductOptionArgs = {
  data: ProductOptionInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateProductVariantArgs = {
  data: ProductVariantInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateProjectArgs = {
  data: ProjectInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateProjectPlanBoardArgs = {
  data: ProjectPlanBoardInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateProjectPlanItemArgs = {
  data: ProjectPlanItemInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateProjectRepoArgs = {
  data: ProjectRepoInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdatePromotionArgs = {
  data: PromotionInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateProviderProfileArgs = {
  data: ProviderProfileInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateRatsonArgs = {
  data: RatsonInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateRatsonMatchJobArgs = {
  data: RatsonMatchJobInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateRatsonProposalArgs = {
  data: RatsonProposalInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateRatsonShareArgs = {
  data: RatsonShareInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateResourceBookingArgs = {
  data: ResourceBookingInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateRichtextArgs = {
  data: RichtextInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateRikmaEventArgs = {
  data: RikmaEventInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateRikmaStakeArgs = {
  data: RikmaStakeInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateRikmashArgs = {
  data: RikmashInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateRosterPeriodArgs = {
  data: RosterPeriodInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateSaleArgs = {
  data: SaleInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateSealedEnvelopeArgs = {
  data: SealedEnvelopeInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateSeederArgs = {
  data: SeederInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateSheirutArgs = {
  data: SheirutInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateSheirutFulfillmentArgs = {
  data: SheirutFulfillmentInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateSheirutnegoArgs = {
  data: SheirutnegoInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateSheirutpendArgs = {
  data: SheirutpendInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateShiftArgs = {
  data: ShiftInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateShiftAssignmentArgs = {
  data: ShiftAssignmentInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateShiftAvailabilityArgs = {
  data: ShiftAvailabilityInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateShiftPlanArgs = {
  data: ShiftPlanInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateSidurArgs = {
  data: SidurInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateSiteReportArgs = {
  data: SiteReportInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateSiteShareContributionArgs = {
  data: SiteShareContributionInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateSkillArgs = {
  data: SkillInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateSolutionArgs = {
  data: SolutionInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateSpArgs = {
  data: SpInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateSpaceDocArgs = {
  data: SpaceDocInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateStipendPaymentArgs = {
  data: StipendPaymentInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateStipendPledgeArgs = {
  data: StipendPledgeInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateStipendProgramArgs = {
  data: StipendProgramInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateTafkidimArgs = {
  data: TafkidimInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateTextTranslationArgs = {
  data: TextTranslationInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateTikunolamArgs = {
  data: TikunolamInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateTimegramaArgs = {
  data: TimegramaInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateTimerArgs = {
  data: TimerInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateTosplitArgs = {
  data: TosplitInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateTranslateArgs = {
  data: TranslateInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateUploadFileArgs = {
  data: UploadFileInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateUploadFolderArgs = {
  data: UploadFolderInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateUserKeyArgs = {
  data: UserKeyInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateUsersPermissionsRoleArgs = {
  data: UsersPermissionsRoleInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateUsersPermissionsUserArgs = {
  data: UsersPermissionsUserInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateVallueArgs = {
  data: VallueInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateVoteArgs = {
  data: VoteInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateWantArgs = {
  data: WantInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateWelcomTopArgs = {
  data: WelcomTopInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateWhatandwhyArgs = {
  data: WhatandwhyInput;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateWorkWayArgs = {
  data: WorkWayInput;
  id: Scalars['ID']['input'];
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type MutationUpdateYatArgs = {
  data: YatInput;
  id: Scalars['ID']['input'];
};


export type MutationUpdateZoharArgs = {
  data: ZoharInput;
  id: Scalars['ID']['input'];
};


export type MutationUploadArgs = {
  field?: InputMaybe<Scalars['String']['input']>;
  file: Scalars['Upload']['input'];
  info?: InputMaybe<FileInfoInput>;
  ref?: InputMaybe<Scalars['String']['input']>;
  refId?: InputMaybe<Scalars['ID']['input']>;
};

export type Nego = {
  __typename?: 'Nego';
  acceptedAt?: Maybe<Scalars['DateTime']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  decision?: Maybe<DecisionEntityResponse>;
  des?: Maybe<Scalars['JSON']['output']>;
  fixprice?: Maybe<Scalars['Boolean']['output']>;
  kindOf?: Maybe<Enum_Nego_Kindof>;
  location?: Maybe<Array<Maybe<ComponentNewLocation>>>;
  maap?: Maybe<MaapEntityResponse>;
  mashaabims?: Maybe<MashaabimRelationResponseCollection>;
  matanot?: Maybe<MatanotEntityResponse>;
  matanotpend?: Maybe<MatanotpendEntityResponse>;
  missions?: Maybe<MissionRelationResponseCollection>;
  name?: Maybe<Scalars['String']['output']>;
  price?: Maybe<Scalars['Float']['output']>;
  proposedHours?: Maybe<Scalars['Float']['output']>;
  proposedPrice?: Maybe<Scalars['Float']['output']>;
  proposedQuantity?: Maybe<Scalars['Float']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  quant?: Maybe<Scalars['Float']['output']>;
  ratson_proposal?: Maybe<RatsonProposalEntityResponse>;
  recipeMission?: Maybe<MatanotRecipeMissionRelationResponseCollection>;
  recipeResource?: Maybe<MatanotRecipeResourceRelationResponseCollection>;
  rejectedAt?: Maybe<Scalars['DateTime']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  votes?: Maybe<VoteRelationResponseCollection>;
};


export type NegoLocationArgs = {
  filters?: InputMaybe<ComponentNewLocationFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type NegoMashaabimsArgs = {
  filters?: InputMaybe<MashaabimFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type NegoMissionsArgs = {
  filters?: InputMaybe<MissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type NegoRecipeMissionArgs = {
  filters?: InputMaybe<MatanotRecipeMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type NegoRecipeResourceArgs = {
  filters?: InputMaybe<MatanotRecipeResourceFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type NegoVotesArgs = {
  filters?: InputMaybe<VoteFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type NegoEntity = {
  __typename?: 'NegoEntity';
  attributes?: Maybe<Nego>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type NegoEntityResponse = {
  __typename?: 'NegoEntityResponse';
  data?: Maybe<NegoEntity>;
};

export type NegoEntityResponseCollection = {
  __typename?: 'NegoEntityResponseCollection';
  data: Array<NegoEntity>;
  meta: ResponseCollectionMeta;
};

export type NegoFiltersInput = {
  acceptedAt?: InputMaybe<DateTimeFilterInput>;
  and?: InputMaybe<Array<InputMaybe<NegoFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  decision?: InputMaybe<DecisionFiltersInput>;
  des?: InputMaybe<JsonFilterInput>;
  fixprice?: InputMaybe<BooleanFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  kindOf?: InputMaybe<StringFilterInput>;
  location?: InputMaybe<ComponentNewLocationFiltersInput>;
  maap?: InputMaybe<MaapFiltersInput>;
  mashaabims?: InputMaybe<MashaabimFiltersInput>;
  matanot?: InputMaybe<MatanotFiltersInput>;
  matanotpend?: InputMaybe<MatanotpendFiltersInput>;
  missions?: InputMaybe<MissionFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<NegoFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<NegoFiltersInput>>>;
  price?: InputMaybe<FloatFilterInput>;
  proposedHours?: InputMaybe<FloatFilterInput>;
  proposedPrice?: InputMaybe<FloatFilterInput>;
  proposedQuantity?: InputMaybe<FloatFilterInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  quant?: InputMaybe<FloatFilterInput>;
  ratson_proposal?: InputMaybe<RatsonProposalFiltersInput>;
  recipeMission?: InputMaybe<MatanotRecipeMissionFiltersInput>;
  recipeResource?: InputMaybe<MatanotRecipeResourceFiltersInput>;
  rejectedAt?: InputMaybe<DateTimeFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  votes?: InputMaybe<VoteFiltersInput>;
};

export type NegoInput = {
  acceptedAt?: InputMaybe<Scalars['DateTime']['input']>;
  decision?: InputMaybe<Scalars['ID']['input']>;
  des?: InputMaybe<Scalars['JSON']['input']>;
  fixprice?: InputMaybe<Scalars['Boolean']['input']>;
  kindOf?: InputMaybe<Enum_Nego_Kindof>;
  location?: InputMaybe<Array<InputMaybe<ComponentNewLocationInput>>>;
  maap?: InputMaybe<Scalars['ID']['input']>;
  mashaabims?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  matanot?: InputMaybe<Scalars['ID']['input']>;
  matanotpend?: InputMaybe<Scalars['ID']['input']>;
  missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  name?: InputMaybe<Scalars['String']['input']>;
  price?: InputMaybe<Scalars['Float']['input']>;
  proposedHours?: InputMaybe<Scalars['Float']['input']>;
  proposedPrice?: InputMaybe<Scalars['Float']['input']>;
  proposedQuantity?: InputMaybe<Scalars['Float']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  quant?: InputMaybe<Scalars['Float']['input']>;
  ratson_proposal?: InputMaybe<Scalars['ID']['input']>;
  recipeMission?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  recipeResource?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  rejectedAt?: InputMaybe<Scalars['DateTime']['input']>;
  votes?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type NegoMash = {
  __typename?: 'NegoMash';
  askm?: Maybe<AskmEntityResponse>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  cycleSize?: Maybe<Scalars['Int']['output']>;
  descrip?: Maybe<Scalars['String']['output']>;
  easy?: Maybe<Scalars['Float']['output']>;
  hm?: Maybe<Scalars['Float']['output']>;
  isOriginal?: Maybe<Scalars['Boolean']['output']>;
  kindOf?: Maybe<Enum_Negomash_Kindof>;
  linkto?: Maybe<Scalars['String']['output']>;
  location?: Maybe<Array<Maybe<ComponentNewLocation>>>;
  name?: Maybe<Scalars['String']['output']>;
  open_mashaabim?: Maybe<OpenMashaabimEntityResponse>;
  ordern?: Maybe<Scalars['Int']['output']>;
  pmash?: Maybe<PmashEntityResponse>;
  price?: Maybe<Scalars['Float']['output']>;
  proposedBy?: Maybe<Enum_Negomash_Proposedby>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  recurring?: Maybe<Scalars['Boolean']['output']>;
  spnot?: Maybe<Scalars['String']['output']>;
  sqadualed?: Maybe<Scalars['DateTime']['output']>;
  sqadualedf?: Maybe<Scalars['DateTime']['output']>;
  status?: Maybe<Enum_Negomash_Status>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users?: Maybe<Array<Maybe<ComponentProjectsVots>>>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
};


export type NegoMashLocationArgs = {
  filters?: InputMaybe<ComponentNewLocationFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type NegoMashUsersArgs = {
  filters?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type NegoMashEntity = {
  __typename?: 'NegoMashEntity';
  attributes?: Maybe<NegoMash>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type NegoMashEntityResponse = {
  __typename?: 'NegoMashEntityResponse';
  data?: Maybe<NegoMashEntity>;
};

export type NegoMashEntityResponseCollection = {
  __typename?: 'NegoMashEntityResponseCollection';
  data: Array<NegoMashEntity>;
  meta: ResponseCollectionMeta;
};

export type NegoMashFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<NegoMashFiltersInput>>>;
  askm?: InputMaybe<AskmFiltersInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  cycleSize?: InputMaybe<IntFilterInput>;
  descrip?: InputMaybe<StringFilterInput>;
  easy?: InputMaybe<FloatFilterInput>;
  hm?: InputMaybe<FloatFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  isOriginal?: InputMaybe<BooleanFilterInput>;
  kindOf?: InputMaybe<StringFilterInput>;
  linkto?: InputMaybe<StringFilterInput>;
  location?: InputMaybe<ComponentNewLocationFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<NegoMashFiltersInput>;
  open_mashaabim?: InputMaybe<OpenMashaabimFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<NegoMashFiltersInput>>>;
  ordern?: InputMaybe<IntFilterInput>;
  pmash?: InputMaybe<PmashFiltersInput>;
  price?: InputMaybe<FloatFilterInput>;
  proposedBy?: InputMaybe<StringFilterInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  recurring?: InputMaybe<BooleanFilterInput>;
  spnot?: InputMaybe<StringFilterInput>;
  sqadualed?: InputMaybe<DateTimeFilterInput>;
  sqadualedf?: InputMaybe<DateTimeFilterInput>;
  status?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type NegoMashInput = {
  askm?: InputMaybe<Scalars['ID']['input']>;
  cycleSize?: InputMaybe<Scalars['Int']['input']>;
  descrip?: InputMaybe<Scalars['String']['input']>;
  easy?: InputMaybe<Scalars['Float']['input']>;
  hm?: InputMaybe<Scalars['Float']['input']>;
  isOriginal?: InputMaybe<Scalars['Boolean']['input']>;
  kindOf?: InputMaybe<Enum_Negomash_Kindof>;
  linkto?: InputMaybe<Scalars['String']['input']>;
  location?: InputMaybe<Array<InputMaybe<ComponentNewLocationInput>>>;
  name?: InputMaybe<Scalars['String']['input']>;
  open_mashaabim?: InputMaybe<Scalars['ID']['input']>;
  ordern?: InputMaybe<Scalars['Int']['input']>;
  pmash?: InputMaybe<Scalars['ID']['input']>;
  price?: InputMaybe<Scalars['Float']['input']>;
  proposedBy?: InputMaybe<Enum_Negomash_Proposedby>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  recurring?: InputMaybe<Scalars['Boolean']['input']>;
  spnot?: InputMaybe<Scalars['String']['input']>;
  sqadualed?: InputMaybe<Scalars['DateTime']['input']>;
  sqadualedf?: InputMaybe<Scalars['DateTime']['input']>;
  status?: InputMaybe<Enum_Negomash_Status>;
  users?: InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
};

export type NegoMashRelationResponseCollection = {
  __typename?: 'NegoMashRelationResponseCollection';
  data: Array<NegoMashEntity>;
};

export type NegoRelationResponseCollection = {
  __typename?: 'NegoRelationResponseCollection';
  data: Array<NegoEntity>;
};

export type Negopendmission = {
  __typename?: 'Negopendmission';
  acts?: Maybe<ActRelationResponseCollection>;
  ask?: Maybe<AskEntityResponse>;
  baseRate?: Maybe<Scalars['Float']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  date?: Maybe<Scalars['DateTime']['output']>;
  dates?: Maybe<Scalars['DateTime']['output']>;
  descrip?: Maybe<Scalars['String']['output']>;
  filds?: Maybe<ComponentNewNego>;
  hearotMeyuchadot?: Maybe<Scalars['String']['output']>;
  howMany?: Maybe<Scalars['Long']['output']>;
  isMonth?: Maybe<Scalars['Boolean']['output']>;
  isOriginal?: Maybe<Scalars['Boolean']['output']>;
  isRishon?: Maybe<Scalars['Boolean']['output']>;
  location?: Maybe<Array<Maybe<ComponentNewLocation>>>;
  name?: Maybe<Scalars['String']['output']>;
  noofhours?: Maybe<Scalars['Float']['output']>;
  open_mission?: Maybe<OpenMissionEntityResponse>;
  ordern?: Maybe<Scalars['Int']['output']>;
  pendm?: Maybe<PendmEntityResponse>;
  perhour?: Maybe<Scalars['Float']['output']>;
  proposedBy?: Maybe<Enum_Negopendmission_Proposedby>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  shiftPattern?: Maybe<Scalars['JSON']['output']>;
  shiftsMax?: Maybe<Scalars['Int']['output']>;
  shiftsMin?: Maybe<Scalars['Int']['output']>;
  skills?: Maybe<SkillRelationResponseCollection>;
  status?: Maybe<Enum_Negopendmission_Status>;
  tafkidims?: Maybe<TafkidimRelationResponseCollection>;
  total?: Maybe<Scalars['Float']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
  vots?: Maybe<Array<Maybe<ComponentProjectsVots>>>;
  work_ways?: Maybe<WorkWayRelationResponseCollection>;
};


export type NegopendmissionActsArgs = {
  filters?: InputMaybe<ActFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type NegopendmissionLocationArgs = {
  filters?: InputMaybe<ComponentNewLocationFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type NegopendmissionSkillsArgs = {
  filters?: InputMaybe<SkillFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type NegopendmissionTafkidimsArgs = {
  filters?: InputMaybe<TafkidimFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type NegopendmissionVotsArgs = {
  filters?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type NegopendmissionWork_WaysArgs = {
  filters?: InputMaybe<WorkWayFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type NegopendmissionEntity = {
  __typename?: 'NegopendmissionEntity';
  attributes?: Maybe<Negopendmission>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type NegopendmissionEntityResponse = {
  __typename?: 'NegopendmissionEntityResponse';
  data?: Maybe<NegopendmissionEntity>;
};

export type NegopendmissionEntityResponseCollection = {
  __typename?: 'NegopendmissionEntityResponseCollection';
  data: Array<NegopendmissionEntity>;
  meta: ResponseCollectionMeta;
};

export type NegopendmissionFiltersInput = {
  acts?: InputMaybe<ActFiltersInput>;
  and?: InputMaybe<Array<InputMaybe<NegopendmissionFiltersInput>>>;
  ask?: InputMaybe<AskFiltersInput>;
  baseRate?: InputMaybe<FloatFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  date?: InputMaybe<DateTimeFilterInput>;
  dates?: InputMaybe<DateTimeFilterInput>;
  descrip?: InputMaybe<StringFilterInput>;
  filds?: InputMaybe<ComponentNewNegoFiltersInput>;
  hearotMeyuchadot?: InputMaybe<StringFilterInput>;
  howMany?: InputMaybe<LongFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  isMonth?: InputMaybe<BooleanFilterInput>;
  isOriginal?: InputMaybe<BooleanFilterInput>;
  isRishon?: InputMaybe<BooleanFilterInput>;
  location?: InputMaybe<ComponentNewLocationFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  noofhours?: InputMaybe<FloatFilterInput>;
  not?: InputMaybe<NegopendmissionFiltersInput>;
  open_mission?: InputMaybe<OpenMissionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<NegopendmissionFiltersInput>>>;
  ordern?: InputMaybe<IntFilterInput>;
  pendm?: InputMaybe<PendmFiltersInput>;
  perhour?: InputMaybe<FloatFilterInput>;
  proposedBy?: InputMaybe<StringFilterInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  shiftPattern?: InputMaybe<JsonFilterInput>;
  shiftsMax?: InputMaybe<IntFilterInput>;
  shiftsMin?: InputMaybe<IntFilterInput>;
  skills?: InputMaybe<SkillFiltersInput>;
  status?: InputMaybe<StringFilterInput>;
  tafkidims?: InputMaybe<TafkidimFiltersInput>;
  total?: InputMaybe<FloatFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
  vots?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  work_ways?: InputMaybe<WorkWayFiltersInput>;
};

export type NegopendmissionInput = {
  acts?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  ask?: InputMaybe<Scalars['ID']['input']>;
  baseRate?: InputMaybe<Scalars['Float']['input']>;
  date?: InputMaybe<Scalars['DateTime']['input']>;
  dates?: InputMaybe<Scalars['DateTime']['input']>;
  descrip?: InputMaybe<Scalars['String']['input']>;
  filds?: InputMaybe<ComponentNewNegoInput>;
  hearotMeyuchadot?: InputMaybe<Scalars['String']['input']>;
  howMany?: InputMaybe<Scalars['Long']['input']>;
  isMonth?: InputMaybe<Scalars['Boolean']['input']>;
  isOriginal?: InputMaybe<Scalars['Boolean']['input']>;
  isRishon?: InputMaybe<Scalars['Boolean']['input']>;
  location?: InputMaybe<Array<InputMaybe<ComponentNewLocationInput>>>;
  name?: InputMaybe<Scalars['String']['input']>;
  noofhours?: InputMaybe<Scalars['Float']['input']>;
  open_mission?: InputMaybe<Scalars['ID']['input']>;
  ordern?: InputMaybe<Scalars['Int']['input']>;
  pendm?: InputMaybe<Scalars['ID']['input']>;
  perhour?: InputMaybe<Scalars['Float']['input']>;
  proposedBy?: InputMaybe<Enum_Negopendmission_Proposedby>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  shiftPattern?: InputMaybe<Scalars['JSON']['input']>;
  shiftsMax?: InputMaybe<Scalars['Int']['input']>;
  shiftsMin?: InputMaybe<Scalars['Int']['input']>;
  skills?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  status?: InputMaybe<Enum_Negopendmission_Status>;
  tafkidims?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  total?: InputMaybe<Scalars['Float']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
  vots?: InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>;
  work_ways?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type NegopendmissionRelationResponseCollection = {
  __typename?: 'NegopendmissionRelationResponseCollection';
  data: Array<NegopendmissionEntity>;
};

export type Negotiation = {
  __typename?: 'Negotiation';
  arguments?: Maybe<ArgumentRelationResponseCollection>;
  clauses?: Maybe<ClauseRelationResponseCollection>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  createdByEmail?: Maybe<Scalars['String']['output']>;
  creator?: Maybe<UsersPermissionsUserEntityResponse>;
  cuntries?: Maybe<CuntryRelationResponseCollection>;
  currentRound?: Maybe<Scalars['Int']['output']>;
  description?: Maybe<Scalars['String']['output']>;
  isLocal?: Maybe<Scalars['Boolean']['output']>;
  issues?: Maybe<IssueRelationResponseCollection>;
  maxRounds?: Maybe<Scalars['Int']['output']>;
  ownerExternalId?: Maybe<Scalars['String']['output']>;
  participants?: Maybe<UsersPermissionsUserRelationResponseCollection>;
  positions?: Maybe<PositionRelationResponseCollection>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  resolution?: Maybe<Scalars['JSON']['output']>;
  scaleMax?: Maybe<Scalars['Int']['output']>;
  scaleMin?: Maybe<Scalars['Int']['output']>;
  shareToken?: Maybe<Scalars['String']['output']>;
  sourceId?: Maybe<Scalars['String']['output']>;
  sourceMeta?: Maybe<Scalars['JSON']['output']>;
  sourceType?: Maybe<Scalars['String']['output']>;
  status?: Maybe<Enum_Negotiation_Status>;
  topic?: Maybe<Scalars['String']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  visibility?: Maybe<Enum_Negotiation_Visibility>;
};


export type NegotiationArgumentsArgs = {
  filters?: InputMaybe<ArgumentFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type NegotiationClausesArgs = {
  filters?: InputMaybe<ClauseFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type NegotiationCuntriesArgs = {
  filters?: InputMaybe<CuntryFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type NegotiationIssuesArgs = {
  filters?: InputMaybe<IssueFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type NegotiationParticipantsArgs = {
  filters?: InputMaybe<UsersPermissionsUserFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type NegotiationPositionsArgs = {
  filters?: InputMaybe<PositionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type NegotiationEntity = {
  __typename?: 'NegotiationEntity';
  attributes?: Maybe<Negotiation>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type NegotiationEntityResponse = {
  __typename?: 'NegotiationEntityResponse';
  data?: Maybe<NegotiationEntity>;
};

export type NegotiationEntityResponseCollection = {
  __typename?: 'NegotiationEntityResponseCollection';
  data: Array<NegotiationEntity>;
  meta: ResponseCollectionMeta;
};

export type NegotiationFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<NegotiationFiltersInput>>>;
  arguments?: InputMaybe<ArgumentFiltersInput>;
  clauses?: InputMaybe<ClauseFiltersInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  createdByEmail?: InputMaybe<StringFilterInput>;
  creator?: InputMaybe<UsersPermissionsUserFiltersInput>;
  cuntries?: InputMaybe<CuntryFiltersInput>;
  currentRound?: InputMaybe<IntFilterInput>;
  description?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  isLocal?: InputMaybe<BooleanFilterInput>;
  issues?: InputMaybe<IssueFiltersInput>;
  maxRounds?: InputMaybe<IntFilterInput>;
  not?: InputMaybe<NegotiationFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<NegotiationFiltersInput>>>;
  ownerExternalId?: InputMaybe<StringFilterInput>;
  participants?: InputMaybe<UsersPermissionsUserFiltersInput>;
  positions?: InputMaybe<PositionFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  resolution?: InputMaybe<JsonFilterInput>;
  scaleMax?: InputMaybe<IntFilterInput>;
  scaleMin?: InputMaybe<IntFilterInput>;
  shareToken?: InputMaybe<StringFilterInput>;
  sourceId?: InputMaybe<StringFilterInput>;
  sourceMeta?: InputMaybe<JsonFilterInput>;
  sourceType?: InputMaybe<StringFilterInput>;
  status?: InputMaybe<StringFilterInput>;
  topic?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  visibility?: InputMaybe<StringFilterInput>;
};

export type NegotiationInput = {
  arguments?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  clauses?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  createdByEmail?: InputMaybe<Scalars['String']['input']>;
  creator?: InputMaybe<Scalars['ID']['input']>;
  cuntries?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  currentRound?: InputMaybe<Scalars['Int']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  isLocal?: InputMaybe<Scalars['Boolean']['input']>;
  issues?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  maxRounds?: InputMaybe<Scalars['Int']['input']>;
  ownerExternalId?: InputMaybe<Scalars['String']['input']>;
  participants?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  positions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  resolution?: InputMaybe<Scalars['JSON']['input']>;
  scaleMax?: InputMaybe<Scalars['Int']['input']>;
  scaleMin?: InputMaybe<Scalars['Int']['input']>;
  shareToken?: InputMaybe<Scalars['String']['input']>;
  sourceId?: InputMaybe<Scalars['String']['input']>;
  sourceMeta?: InputMaybe<Scalars['JSON']['input']>;
  sourceType?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<Enum_Negotiation_Status>;
  topic?: InputMaybe<Scalars['String']['input']>;
  visibility?: InputMaybe<Enum_Negotiation_Visibility>;
};

export type NegotiationRelationResponseCollection = {
  __typename?: 'NegotiationRelationResponseCollection';
  data: Array<NegotiationEntity>;
};

export type NoticeDismissal = {
  __typename?: 'NoticeDismissal';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  noticeKey: Scalars['String']['output'];
  until?: Maybe<Scalars['DateTime']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
};

export type NoticeDismissalEntity = {
  __typename?: 'NoticeDismissalEntity';
  attributes?: Maybe<NoticeDismissal>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type NoticeDismissalEntityResponse = {
  __typename?: 'NoticeDismissalEntityResponse';
  data?: Maybe<NoticeDismissalEntity>;
};

export type NoticeDismissalEntityResponseCollection = {
  __typename?: 'NoticeDismissalEntityResponseCollection';
  data: Array<NoticeDismissalEntity>;
  meta: ResponseCollectionMeta;
};

export type NoticeDismissalFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<NoticeDismissalFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  not?: InputMaybe<NoticeDismissalFiltersInput>;
  noticeKey?: InputMaybe<StringFilterInput>;
  or?: InputMaybe<Array<InputMaybe<NoticeDismissalFiltersInput>>>;
  until?: InputMaybe<DateTimeFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type NoticeDismissalInput = {
  noticeKey?: InputMaybe<Scalars['String']['input']>;
  until?: InputMaybe<Scalars['DateTime']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
};

export type NoticePref = {
  __typename?: 'NoticePref';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  lastSeenAt?: Maybe<Scalars['DateTime']['output']>;
  milon?: Maybe<Scalars['JSON']['output']>;
  mutedProjects?: Maybe<Scalars['JSON']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
};

export type NoticePrefEntity = {
  __typename?: 'NoticePrefEntity';
  attributes?: Maybe<NoticePref>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type NoticePrefEntityResponse = {
  __typename?: 'NoticePrefEntityResponse';
  data?: Maybe<NoticePrefEntity>;
};

export type NoticePrefEntityResponseCollection = {
  __typename?: 'NoticePrefEntityResponseCollection';
  data: Array<NoticePrefEntity>;
  meta: ResponseCollectionMeta;
};

export type NoticePrefFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<NoticePrefFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  lastSeenAt?: InputMaybe<DateTimeFilterInput>;
  milon?: InputMaybe<JsonFilterInput>;
  mutedProjects?: InputMaybe<JsonFilterInput>;
  not?: InputMaybe<NoticePrefFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<NoticePrefFiltersInput>>>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type NoticePrefInput = {
  lastSeenAt?: InputMaybe<Scalars['DateTime']['input']>;
  milon?: InputMaybe<Scalars['JSON']['input']>;
  mutedProjects?: InputMaybe<Scalars['JSON']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
};

export type OpenMashaabim = {
  __typename?: 'OpenMashaabim';
  archiveEffectiveFrom?: Maybe<Scalars['DateTime']['output']>;
  archive_decisions?: Maybe<DecisionRelationResponseCollection>;
  archived?: Maybe<Scalars['Boolean']['output']>;
  askms?: Maybe<AskmRelationResponseCollection>;
  backfill?: Maybe<Scalars['JSON']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  cycleSize?: Maybe<Scalars['Int']['output']>;
  declinedsps?: Maybe<SpRelationResponseCollection>;
  descrip?: Maybe<Scalars['String']['output']>;
  dormancyDays?: Maybe<Scalars['Int']['output']>;
  easy?: Maybe<Scalars['Float']['output']>;
  entryCurrency?: Maybe<Scalars['String']['output']>;
  entryRate?: Maybe<Scalars['Float']['output']>;
  extractedKey?: Maybe<Scalars['String']['output']>;
  haamadapruvs?: Maybe<HaamadapruvRelationResponseCollection>;
  haamadas?: Maybe<HaamadaRelationResponseCollection>;
  hm?: Maybe<Scalars['Float']['output']>;
  howMeny?: Maybe<Scalars['Long']['output']>;
  isMust?: Maybe<Scalars['Boolean']['output']>;
  isYesod?: Maybe<Scalars['Boolean']['output']>;
  kindOf?: Maybe<Enum_Openmashaabim_Kindof>;
  lifecycle?: Maybe<Enum_Openmashaabim_Lifecycle>;
  linkto?: Maybe<Scalars['String']['output']>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<OpenMashaabimRelationResponseCollection>;
  location?: Maybe<ComponentNewLocation>;
  maagad?: Maybe<MaagadEntityResponse>;
  maap?: Maybe<MaapEntityResponse>;
  mashaabim?: Maybe<MashaabimEntityResponse>;
  match_suggestions?: Maybe<MatchSuggestionRelationResponseCollection>;
  name?: Maybe<Scalars['String']['output']>;
  nego_mashes?: Maybe<NegoMashRelationResponseCollection>;
  partofs?: Maybe<PartofRelationResponseCollection>;
  pmash?: Maybe<PmashEntityResponse>;
  price?: Maybe<Scalars['Float']['output']>;
  project?: Maybe<ProjectEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  ratson?: Maybe<RatsonEntityResponse>;
  ratson_proposal?: Maybe<RatsonProposalEntityResponse>;
  recurring?: Maybe<Scalars['Boolean']['output']>;
  rikmashes?: Maybe<RikmashRelationResponseCollection>;
  source?: Maybe<Enum_Openmashaabim_Source>;
  splited?: Maybe<Scalars['Boolean']['output']>;
  spnot?: Maybe<Scalars['String']['output']>;
  sps?: Maybe<SpRelationResponseCollection>;
  sqadualed?: Maybe<Scalars['DateTime']['output']>;
  sqadualedf?: Maybe<Scalars['DateTime']['output']>;
  stipend_program?: Maybe<StipendProgramEntityResponse>;
  timegrama?: Maybe<TimegramaEntityResponse>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users?: Maybe<UsersPermissionsUserRelationResponseCollection>;
};


export type OpenMashaabimArchive_DecisionsArgs = {
  filters?: InputMaybe<DecisionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OpenMashaabimAskmsArgs = {
  filters?: InputMaybe<AskmFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OpenMashaabimDeclinedspsArgs = {
  filters?: InputMaybe<SpFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OpenMashaabimHaamadapruvsArgs = {
  filters?: InputMaybe<HaamadapruvFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OpenMashaabimHaamadasArgs = {
  filters?: InputMaybe<HaamadaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OpenMashaabimLocalizationsArgs = {
  filters?: InputMaybe<OpenMashaabimFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OpenMashaabimMatch_SuggestionsArgs = {
  filters?: InputMaybe<MatchSuggestionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OpenMashaabimNego_MashesArgs = {
  filters?: InputMaybe<NegoMashFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OpenMashaabimPartofsArgs = {
  filters?: InputMaybe<PartofFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OpenMashaabimRikmashesArgs = {
  filters?: InputMaybe<RikmashFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OpenMashaabimSpsArgs = {
  filters?: InputMaybe<SpFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OpenMashaabimUsersArgs = {
  filters?: InputMaybe<UsersPermissionsUserFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type OpenMashaabimEntity = {
  __typename?: 'OpenMashaabimEntity';
  attributes?: Maybe<OpenMashaabim>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type OpenMashaabimEntityResponse = {
  __typename?: 'OpenMashaabimEntityResponse';
  data?: Maybe<OpenMashaabimEntity>;
};

export type OpenMashaabimEntityResponseCollection = {
  __typename?: 'OpenMashaabimEntityResponseCollection';
  data: Array<OpenMashaabimEntity>;
  meta: ResponseCollectionMeta;
};

export type OpenMashaabimFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<OpenMashaabimFiltersInput>>>;
  archiveEffectiveFrom?: InputMaybe<DateTimeFilterInput>;
  archive_decisions?: InputMaybe<DecisionFiltersInput>;
  archived?: InputMaybe<BooleanFilterInput>;
  askms?: InputMaybe<AskmFiltersInput>;
  backfill?: InputMaybe<JsonFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  cycleSize?: InputMaybe<IntFilterInput>;
  declinedsps?: InputMaybe<SpFiltersInput>;
  descrip?: InputMaybe<StringFilterInput>;
  dormancyDays?: InputMaybe<IntFilterInput>;
  easy?: InputMaybe<FloatFilterInput>;
  entryCurrency?: InputMaybe<StringFilterInput>;
  entryRate?: InputMaybe<FloatFilterInput>;
  extractedKey?: InputMaybe<StringFilterInput>;
  haamadapruvs?: InputMaybe<HaamadapruvFiltersInput>;
  haamadas?: InputMaybe<HaamadaFiltersInput>;
  hm?: InputMaybe<FloatFilterInput>;
  howMeny?: InputMaybe<LongFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  isMust?: InputMaybe<BooleanFilterInput>;
  isYesod?: InputMaybe<BooleanFilterInput>;
  kindOf?: InputMaybe<StringFilterInput>;
  lifecycle?: InputMaybe<StringFilterInput>;
  linkto?: InputMaybe<StringFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<OpenMashaabimFiltersInput>;
  location?: InputMaybe<ComponentNewLocationFiltersInput>;
  maagad?: InputMaybe<MaagadFiltersInput>;
  maap?: InputMaybe<MaapFiltersInput>;
  mashaabim?: InputMaybe<MashaabimFiltersInput>;
  match_suggestions?: InputMaybe<MatchSuggestionFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  nego_mashes?: InputMaybe<NegoMashFiltersInput>;
  not?: InputMaybe<OpenMashaabimFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<OpenMashaabimFiltersInput>>>;
  partofs?: InputMaybe<PartofFiltersInput>;
  pmash?: InputMaybe<PmashFiltersInput>;
  price?: InputMaybe<FloatFilterInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  ratson?: InputMaybe<RatsonFiltersInput>;
  ratson_proposal?: InputMaybe<RatsonProposalFiltersInput>;
  recurring?: InputMaybe<BooleanFilterInput>;
  rikmashes?: InputMaybe<RikmashFiltersInput>;
  source?: InputMaybe<StringFilterInput>;
  splited?: InputMaybe<BooleanFilterInput>;
  spnot?: InputMaybe<StringFilterInput>;
  sps?: InputMaybe<SpFiltersInput>;
  sqadualed?: InputMaybe<DateTimeFilterInput>;
  sqadualedf?: InputMaybe<DateTimeFilterInput>;
  stipend_program?: InputMaybe<StipendProgramFiltersInput>;
  timegrama?: InputMaybe<TimegramaFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type OpenMashaabimInput = {
  archiveEffectiveFrom?: InputMaybe<Scalars['DateTime']['input']>;
  archive_decisions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  askms?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  backfill?: InputMaybe<Scalars['JSON']['input']>;
  cycleSize?: InputMaybe<Scalars['Int']['input']>;
  declinedsps?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  descrip?: InputMaybe<Scalars['String']['input']>;
  dormancyDays?: InputMaybe<Scalars['Int']['input']>;
  easy?: InputMaybe<Scalars['Float']['input']>;
  entryCurrency?: InputMaybe<Scalars['String']['input']>;
  entryRate?: InputMaybe<Scalars['Float']['input']>;
  extractedKey?: InputMaybe<Scalars['String']['input']>;
  haamadapruvs?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  haamadas?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  hm?: InputMaybe<Scalars['Float']['input']>;
  howMeny?: InputMaybe<Scalars['Long']['input']>;
  isMust?: InputMaybe<Scalars['Boolean']['input']>;
  isYesod?: InputMaybe<Scalars['Boolean']['input']>;
  kindOf?: InputMaybe<Enum_Openmashaabim_Kindof>;
  lifecycle?: InputMaybe<Enum_Openmashaabim_Lifecycle>;
  linkto?: InputMaybe<Scalars['String']['input']>;
  location?: InputMaybe<ComponentNewLocationInput>;
  maagad?: InputMaybe<Scalars['ID']['input']>;
  maap?: InputMaybe<Scalars['ID']['input']>;
  mashaabim?: InputMaybe<Scalars['ID']['input']>;
  match_suggestions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  name?: InputMaybe<Scalars['String']['input']>;
  nego_mashes?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  partofs?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pmash?: InputMaybe<Scalars['ID']['input']>;
  price?: InputMaybe<Scalars['Float']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  ratson?: InputMaybe<Scalars['ID']['input']>;
  ratson_proposal?: InputMaybe<Scalars['ID']['input']>;
  recurring?: InputMaybe<Scalars['Boolean']['input']>;
  rikmashes?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  source?: InputMaybe<Enum_Openmashaabim_Source>;
  splited?: InputMaybe<Scalars['Boolean']['input']>;
  spnot?: InputMaybe<Scalars['String']['input']>;
  sps?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sqadualed?: InputMaybe<Scalars['DateTime']['input']>;
  sqadualedf?: InputMaybe<Scalars['DateTime']['input']>;
  stipend_program?: InputMaybe<Scalars['ID']['input']>;
  timegrama?: InputMaybe<Scalars['ID']['input']>;
  users?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type OpenMashaabimRelationResponseCollection = {
  __typename?: 'OpenMashaabimRelationResponseCollection';
  data: Array<OpenMashaabimEntity>;
};

export type OpenMission = {
  __typename?: 'OpenMission';
  acts?: Maybe<ActRelationResponseCollection>;
  archiveEffectiveFrom?: Maybe<Scalars['DateTime']['output']>;
  archive_decisions?: Maybe<DecisionRelationResponseCollection>;
  archived: Scalars['Boolean']['output'];
  asks?: Maybe<AskRelationResponseCollection>;
  backfill?: Maybe<Scalars['JSON']['output']>;
  baseRate?: Maybe<Scalars['Float']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  dates?: Maybe<Scalars['DateTime']['output']>;
  declined?: Maybe<UsersPermissionsUserEntityResponse>;
  descrip?: Maybe<Scalars['String']['output']>;
  dormancyDays?: Maybe<Scalars['Int']['output']>;
  entryCurrency?: Maybe<Scalars['String']['output']>;
  entryRate?: Maybe<Scalars['Float']['output']>;
  extractedKey?: Maybe<Scalars['String']['output']>;
  hatzaas?: Maybe<HatzaaRelationResponseCollection>;
  hearotMeyuchadot?: Maybe<Scalars['String']['output']>;
  howMeny?: Maybe<Scalars['Long']['output']>;
  isMust?: Maybe<Scalars['Boolean']['output']>;
  isRishon?: Maybe<Scalars['Boolean']['output']>;
  isYesod?: Maybe<Scalars['Boolean']['output']>;
  isglobal?: Maybe<Scalars['Boolean']['output']>;
  iskvua?: Maybe<Scalars['Boolean']['output']>;
  isshift?: Maybe<Scalars['Boolean']['output']>;
  lifecycle?: Maybe<Enum_Openmission_Lifecycle>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<OpenMissionRelationResponseCollection>;
  location?: Maybe<ComponentNewLocation>;
  maagad?: Maybe<MaagadEntityResponse>;
  match_suggestions?: Maybe<MatchSuggestionRelationResponseCollection>;
  mesimabetahaliches?: Maybe<MesimabetahalichRelationResponseCollection>;
  mission?: Maybe<MissionEntityResponse>;
  name?: Maybe<Scalars['String']['output']>;
  negopendmissions?: Maybe<NegopendmissionRelationResponseCollection>;
  noofhours?: Maybe<Scalars['Float']['output']>;
  partofs?: Maybe<PartofRelationResponseCollection>;
  pendm?: Maybe<PendmEntityResponse>;
  perhour?: Maybe<Scalars['Float']['output']>;
  pledges?: Maybe<PledgeRelationResponseCollection>;
  privatlinks?: Maybe<Scalars['String']['output']>;
  project?: Maybe<ProjectEntityResponse>;
  publicklinks?: Maybe<Scalars['String']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  ratson?: Maybe<RatsonEntityResponse>;
  ratson_proposals?: Maybe<RatsonProposalRelationResponseCollection>;
  rishon?: Maybe<UsersPermissionsUserEntityResponse>;
  rishonves?: Maybe<UsersPermissionsUserRelationResponseCollection>;
  skills?: Maybe<SkillRelationResponseCollection>;
  source?: Maybe<Enum_Openmission_Source>;
  sqadualed?: Maybe<Scalars['DateTime']['output']>;
  stipendCostShare?: Maybe<Scalars['Float']['output']>;
  stipendFunder?: Maybe<UsersPermissionsUserEntityResponse>;
  stipendMode?: Maybe<Enum_Openmission_Stipendmode>;
  stipendRate?: Maybe<Scalars['Float']['output']>;
  stipend_pledges?: Maybe<StipendPledgeRelationResponseCollection>;
  tafkidims?: Maybe<TafkidimRelationResponseCollection>;
  timegrama?: Maybe<TimegramaEntityResponse>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users?: Maybe<UsersPermissionsUserRelationResponseCollection>;
  usersNotRelevant?: Maybe<UsersPermissionsUserEntityResponse>;
  vallues?: Maybe<VallueRelationResponseCollection>;
  work_ways?: Maybe<WorkWayRelationResponseCollection>;
};


export type OpenMissionActsArgs = {
  filters?: InputMaybe<ActFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OpenMissionArchive_DecisionsArgs = {
  filters?: InputMaybe<DecisionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OpenMissionAsksArgs = {
  filters?: InputMaybe<AskFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OpenMissionHatzaasArgs = {
  filters?: InputMaybe<HatzaaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OpenMissionLocalizationsArgs = {
  filters?: InputMaybe<OpenMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OpenMissionMatch_SuggestionsArgs = {
  filters?: InputMaybe<MatchSuggestionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OpenMissionMesimabetahalichesArgs = {
  filters?: InputMaybe<MesimabetahalichFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OpenMissionNegopendmissionsArgs = {
  filters?: InputMaybe<NegopendmissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OpenMissionPartofsArgs = {
  filters?: InputMaybe<PartofFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OpenMissionPledgesArgs = {
  filters?: InputMaybe<PledgeFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OpenMissionRatson_ProposalsArgs = {
  filters?: InputMaybe<RatsonProposalFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OpenMissionRishonvesArgs = {
  filters?: InputMaybe<UsersPermissionsUserFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OpenMissionSkillsArgs = {
  filters?: InputMaybe<SkillFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OpenMissionStipend_PledgesArgs = {
  filters?: InputMaybe<StipendPledgeFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OpenMissionTafkidimsArgs = {
  filters?: InputMaybe<TafkidimFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OpenMissionUsersArgs = {
  filters?: InputMaybe<UsersPermissionsUserFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OpenMissionValluesArgs = {
  filters?: InputMaybe<VallueFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OpenMissionWork_WaysArgs = {
  filters?: InputMaybe<WorkWayFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type OpenMissionEntity = {
  __typename?: 'OpenMissionEntity';
  attributes?: Maybe<OpenMission>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type OpenMissionEntityResponse = {
  __typename?: 'OpenMissionEntityResponse';
  data?: Maybe<OpenMissionEntity>;
};

export type OpenMissionEntityResponseCollection = {
  __typename?: 'OpenMissionEntityResponseCollection';
  data: Array<OpenMissionEntity>;
  meta: ResponseCollectionMeta;
};

export type OpenMissionFiltersInput = {
  acts?: InputMaybe<ActFiltersInput>;
  and?: InputMaybe<Array<InputMaybe<OpenMissionFiltersInput>>>;
  archiveEffectiveFrom?: InputMaybe<DateTimeFilterInput>;
  archive_decisions?: InputMaybe<DecisionFiltersInput>;
  archived?: InputMaybe<BooleanFilterInput>;
  asks?: InputMaybe<AskFiltersInput>;
  backfill?: InputMaybe<JsonFilterInput>;
  baseRate?: InputMaybe<FloatFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  dates?: InputMaybe<DateTimeFilterInput>;
  declined?: InputMaybe<UsersPermissionsUserFiltersInput>;
  descrip?: InputMaybe<StringFilterInput>;
  dormancyDays?: InputMaybe<IntFilterInput>;
  entryCurrency?: InputMaybe<StringFilterInput>;
  entryRate?: InputMaybe<FloatFilterInput>;
  extractedKey?: InputMaybe<StringFilterInput>;
  hatzaas?: InputMaybe<HatzaaFiltersInput>;
  hearotMeyuchadot?: InputMaybe<StringFilterInput>;
  howMeny?: InputMaybe<LongFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  isMust?: InputMaybe<BooleanFilterInput>;
  isRishon?: InputMaybe<BooleanFilterInput>;
  isYesod?: InputMaybe<BooleanFilterInput>;
  isglobal?: InputMaybe<BooleanFilterInput>;
  iskvua?: InputMaybe<BooleanFilterInput>;
  isshift?: InputMaybe<BooleanFilterInput>;
  lifecycle?: InputMaybe<StringFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<OpenMissionFiltersInput>;
  location?: InputMaybe<ComponentNewLocationFiltersInput>;
  maagad?: InputMaybe<MaagadFiltersInput>;
  match_suggestions?: InputMaybe<MatchSuggestionFiltersInput>;
  mesimabetahaliches?: InputMaybe<MesimabetahalichFiltersInput>;
  mission?: InputMaybe<MissionFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  negopendmissions?: InputMaybe<NegopendmissionFiltersInput>;
  noofhours?: InputMaybe<FloatFilterInput>;
  not?: InputMaybe<OpenMissionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<OpenMissionFiltersInput>>>;
  partofs?: InputMaybe<PartofFiltersInput>;
  pendm?: InputMaybe<PendmFiltersInput>;
  perhour?: InputMaybe<FloatFilterInput>;
  pledges?: InputMaybe<PledgeFiltersInput>;
  privatlinks?: InputMaybe<StringFilterInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  publicklinks?: InputMaybe<StringFilterInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  ratson?: InputMaybe<RatsonFiltersInput>;
  ratson_proposals?: InputMaybe<RatsonProposalFiltersInput>;
  rishon?: InputMaybe<UsersPermissionsUserFiltersInput>;
  rishonves?: InputMaybe<UsersPermissionsUserFiltersInput>;
  skills?: InputMaybe<SkillFiltersInput>;
  source?: InputMaybe<StringFilterInput>;
  sqadualed?: InputMaybe<DateTimeFilterInput>;
  stipendCostShare?: InputMaybe<FloatFilterInput>;
  stipendFunder?: InputMaybe<UsersPermissionsUserFiltersInput>;
  stipendMode?: InputMaybe<StringFilterInput>;
  stipendRate?: InputMaybe<FloatFilterInput>;
  stipend_pledges?: InputMaybe<StipendPledgeFiltersInput>;
  tafkidims?: InputMaybe<TafkidimFiltersInput>;
  timegrama?: InputMaybe<TimegramaFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users?: InputMaybe<UsersPermissionsUserFiltersInput>;
  usersNotRelevant?: InputMaybe<UsersPermissionsUserFiltersInput>;
  vallues?: InputMaybe<VallueFiltersInput>;
  work_ways?: InputMaybe<WorkWayFiltersInput>;
};

export type OpenMissionInput = {
  acts?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  archiveEffectiveFrom?: InputMaybe<Scalars['DateTime']['input']>;
  archive_decisions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  asks?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  backfill?: InputMaybe<Scalars['JSON']['input']>;
  baseRate?: InputMaybe<Scalars['Float']['input']>;
  dates?: InputMaybe<Scalars['DateTime']['input']>;
  declined?: InputMaybe<Scalars['ID']['input']>;
  descrip?: InputMaybe<Scalars['String']['input']>;
  dormancyDays?: InputMaybe<Scalars['Int']['input']>;
  entryCurrency?: InputMaybe<Scalars['String']['input']>;
  entryRate?: InputMaybe<Scalars['Float']['input']>;
  extractedKey?: InputMaybe<Scalars['String']['input']>;
  hatzaas?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  hearotMeyuchadot?: InputMaybe<Scalars['String']['input']>;
  howMeny?: InputMaybe<Scalars['Long']['input']>;
  isMust?: InputMaybe<Scalars['Boolean']['input']>;
  isRishon?: InputMaybe<Scalars['Boolean']['input']>;
  isYesod?: InputMaybe<Scalars['Boolean']['input']>;
  isglobal?: InputMaybe<Scalars['Boolean']['input']>;
  iskvua?: InputMaybe<Scalars['Boolean']['input']>;
  isshift?: InputMaybe<Scalars['Boolean']['input']>;
  lifecycle?: InputMaybe<Enum_Openmission_Lifecycle>;
  location?: InputMaybe<ComponentNewLocationInput>;
  maagad?: InputMaybe<Scalars['ID']['input']>;
  match_suggestions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  mesimabetahaliches?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  mission?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  negopendmissions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  noofhours?: InputMaybe<Scalars['Float']['input']>;
  partofs?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pendm?: InputMaybe<Scalars['ID']['input']>;
  perhour?: InputMaybe<Scalars['Float']['input']>;
  pledges?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  privatlinks?: InputMaybe<Scalars['String']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  publicklinks?: InputMaybe<Scalars['String']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  ratson?: InputMaybe<Scalars['ID']['input']>;
  ratson_proposals?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  rishon?: InputMaybe<Scalars['ID']['input']>;
  rishonves?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  skills?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  source?: InputMaybe<Enum_Openmission_Source>;
  sqadualed?: InputMaybe<Scalars['DateTime']['input']>;
  stipendCostShare?: InputMaybe<Scalars['Float']['input']>;
  stipendFunder?: InputMaybe<Scalars['ID']['input']>;
  stipendMode?: InputMaybe<Enum_Openmission_Stipendmode>;
  stipendRate?: InputMaybe<Scalars['Float']['input']>;
  stipend_pledges?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  tafkidims?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  timegrama?: InputMaybe<Scalars['ID']['input']>;
  users?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  usersNotRelevant?: InputMaybe<Scalars['ID']['input']>;
  vallues?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  work_ways?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type OpenMissionRelationResponseCollection = {
  __typename?: 'OpenMissionRelationResponseCollection';
  data: Array<OpenMissionEntity>;
};

export type Opportunity = {
  __typename?: 'Opportunity';
  agentName?: Maybe<Scalars['String']['output']>;
  budgetMax?: Maybe<Scalars['Float']['output']>;
  budgetMin?: Maybe<Scalars['Float']['output']>;
  canonicalUrl?: Maybe<Scalars['String']['output']>;
  compensation?: Maybe<Enum_Opportunity_Compensation>;
  contactPolicy?: Maybe<Enum_Opportunity_Contactpolicy>;
  contentHash?: Maybe<Scalars['String']['output']>;
  contentKey?: Maybe<Scalars['String']['output']>;
  convertedTo?: Maybe<Scalars['JSON']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  currency?: Maybe<Scalars['String']['output']>;
  expiresAt?: Maybe<Scalars['DateTime']['output']>;
  feedback?: Maybe<Enum_Opportunity_Feedback>;
  feedbackAt?: Maybe<Scalars['DateTime']['output']>;
  fitAt?: Maybe<Scalars['DateTime']['output']>;
  fitReasons?: Maybe<Scalars['JSON']['output']>;
  fitScore?: Maybe<Scalars['Int']['output']>;
  importedBy?: Maybe<UsersPermissionsUserEntityResponse>;
  kind?: Maybe<Enum_Opportunity_Kind>;
  locationText?: Maybe<Scalars['String']['output']>;
  project?: Maybe<ProjectEntityResponse>;
  reasonLang?: Maybe<Scalars['String']['output']>;
  reasonText?: Maybe<Scalars['String']['output']>;
  remote?: Maybe<Scalars['Boolean']['output']>;
  seenAt?: Maybe<Scalars['DateTime']['output']>;
  skillWords?: Maybe<Scalars['JSON']['output']>;
  source?: Maybe<Enum_Opportunity_Source>;
  sourceName?: Maybe<Scalars['String']['output']>;
  sourceRef?: Maybe<Scalars['String']['output']>;
  sourceUrl?: Maybe<Scalars['String']['output']>;
  status?: Maybe<Enum_Opportunity_Status>;
  summary?: Maybe<Scalars['String']['output']>;
  title: Scalars['String']['output'];
  trust?: Maybe<Enum_Opportunity_Trust>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  urlKey?: Maybe<Scalars['String']['output']>;
  visibility?: Maybe<Enum_Opportunity_Visibility>;
};

export type OpportunityEntity = {
  __typename?: 'OpportunityEntity';
  attributes?: Maybe<Opportunity>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type OpportunityEntityResponse = {
  __typename?: 'OpportunityEntityResponse';
  data?: Maybe<OpportunityEntity>;
};

export type OpportunityEntityResponseCollection = {
  __typename?: 'OpportunityEntityResponseCollection';
  data: Array<OpportunityEntity>;
  meta: ResponseCollectionMeta;
};

export type OpportunityFiltersInput = {
  agentName?: InputMaybe<StringFilterInput>;
  and?: InputMaybe<Array<InputMaybe<OpportunityFiltersInput>>>;
  budgetMax?: InputMaybe<FloatFilterInput>;
  budgetMin?: InputMaybe<FloatFilterInput>;
  canonicalUrl?: InputMaybe<StringFilterInput>;
  compensation?: InputMaybe<StringFilterInput>;
  contactPolicy?: InputMaybe<StringFilterInput>;
  contentHash?: InputMaybe<StringFilterInput>;
  contentKey?: InputMaybe<StringFilterInput>;
  convertedTo?: InputMaybe<JsonFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  currency?: InputMaybe<StringFilterInput>;
  expiresAt?: InputMaybe<DateTimeFilterInput>;
  feedback?: InputMaybe<StringFilterInput>;
  feedbackAt?: InputMaybe<DateTimeFilterInput>;
  fitAt?: InputMaybe<DateTimeFilterInput>;
  fitReasons?: InputMaybe<JsonFilterInput>;
  fitScore?: InputMaybe<IntFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  importedBy?: InputMaybe<UsersPermissionsUserFiltersInput>;
  kind?: InputMaybe<StringFilterInput>;
  locationText?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<OpportunityFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<OpportunityFiltersInput>>>;
  project?: InputMaybe<ProjectFiltersInput>;
  reasonLang?: InputMaybe<StringFilterInput>;
  reasonText?: InputMaybe<StringFilterInput>;
  remote?: InputMaybe<BooleanFilterInput>;
  seenAt?: InputMaybe<DateTimeFilterInput>;
  skillWords?: InputMaybe<JsonFilterInput>;
  source?: InputMaybe<StringFilterInput>;
  sourceName?: InputMaybe<StringFilterInput>;
  sourceRef?: InputMaybe<StringFilterInput>;
  sourceUrl?: InputMaybe<StringFilterInput>;
  status?: InputMaybe<StringFilterInput>;
  summary?: InputMaybe<StringFilterInput>;
  title?: InputMaybe<StringFilterInput>;
  trust?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  urlKey?: InputMaybe<StringFilterInput>;
  visibility?: InputMaybe<StringFilterInput>;
};

export type OpportunityInput = {
  agentName?: InputMaybe<Scalars['String']['input']>;
  budgetMax?: InputMaybe<Scalars['Float']['input']>;
  budgetMin?: InputMaybe<Scalars['Float']['input']>;
  canonicalUrl?: InputMaybe<Scalars['String']['input']>;
  compensation?: InputMaybe<Enum_Opportunity_Compensation>;
  contactPolicy?: InputMaybe<Enum_Opportunity_Contactpolicy>;
  contentHash?: InputMaybe<Scalars['String']['input']>;
  contentKey?: InputMaybe<Scalars['String']['input']>;
  convertedTo?: InputMaybe<Scalars['JSON']['input']>;
  currency?: InputMaybe<Scalars['String']['input']>;
  expiresAt?: InputMaybe<Scalars['DateTime']['input']>;
  feedback?: InputMaybe<Enum_Opportunity_Feedback>;
  feedbackAt?: InputMaybe<Scalars['DateTime']['input']>;
  fitAt?: InputMaybe<Scalars['DateTime']['input']>;
  fitReasons?: InputMaybe<Scalars['JSON']['input']>;
  fitScore?: InputMaybe<Scalars['Int']['input']>;
  importedBy?: InputMaybe<Scalars['ID']['input']>;
  kind?: InputMaybe<Enum_Opportunity_Kind>;
  locationText?: InputMaybe<Scalars['String']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  reasonLang?: InputMaybe<Scalars['String']['input']>;
  reasonText?: InputMaybe<Scalars['String']['input']>;
  remote?: InputMaybe<Scalars['Boolean']['input']>;
  seenAt?: InputMaybe<Scalars['DateTime']['input']>;
  skillWords?: InputMaybe<Scalars['JSON']['input']>;
  source?: InputMaybe<Enum_Opportunity_Source>;
  sourceName?: InputMaybe<Scalars['String']['input']>;
  sourceRef?: InputMaybe<Scalars['String']['input']>;
  sourceUrl?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<Enum_Opportunity_Status>;
  summary?: InputMaybe<Scalars['String']['input']>;
  title?: InputMaybe<Scalars['String']['input']>;
  trust?: InputMaybe<Enum_Opportunity_Trust>;
  urlKey?: InputMaybe<Scalars['String']['input']>;
  visibility?: InputMaybe<Enum_Opportunity_Visibility>;
};

export type OpportunityRelationResponseCollection = {
  __typename?: 'OpportunityRelationResponseCollection';
  data: Array<OpportunityEntity>;
};

export type Order = {
  __typename?: 'Order';
  acts?: Maybe<ActRelationResponseCollection>;
  archived?: Maybe<Scalars['Boolean']['output']>;
  buyerEmail?: Maybe<Scalars['String']['output']>;
  buyerName?: Maybe<Scalars['String']['output']>;
  buyerPhone?: Maybe<Scalars['String']['output']>;
  buyer_user?: Maybe<UsersPermissionsUserEntityResponse>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  currencyCode?: Maybe<Scalars['String']['output']>;
  customerRef?: Maybe<Scalars['String']['output']>;
  deliveryAddress?: Maybe<Scalars['JSON']['output']>;
  deliveryPreference?: Maybe<Enum_Order_Deliverypreference>;
  displayNumber?: Maybe<Scalars['String']['output']>;
  expiresAt?: Maybe<Scalars['DateTime']['output']>;
  externalId?: Maybe<Scalars['String']['output']>;
  fulfilledAt?: Maybe<Scalars['DateTime']['output']>;
  fulfillmentPending?: Maybe<Scalars['Boolean']['output']>;
  holder?: Maybe<UsersPermissionsUserEntityResponse>;
  leads?: Maybe<LeadRelationResponseCollection>;
  lines?: Maybe<OrderLineRelationResponseCollection>;
  locale?: Maybe<Scalars['String']['output']>;
  note?: Maybe<Scalars['String']['output']>;
  oversold?: Maybe<Scalars['Boolean']['output']>;
  paidAt?: Maybe<Scalars['DateTime']['output']>;
  paymentMethod?: Maybe<Scalars['String']['output']>;
  paymentRef?: Maybe<Scalars['String']['output']>;
  project: ProjectEntityResponse;
  publicTokenHash?: Maybe<Scalars['String']['output']>;
  ref: Scalars['String']['output'];
  requestedDate?: Maybe<Scalars['DateTime']['output']>;
  sales?: Maybe<SaleRelationResponseCollection>;
  sheirutpends?: Maybe<SheirutpendRelationResponseCollection>;
  shippedAt?: Maybe<Scalars['DateTime']['output']>;
  shipping?: Maybe<Scalars['JSON']['output']>;
  source?: Maybe<Enum_Order_Source>;
  status?: Maybe<Enum_Order_Status>;
  stockMoves?: Maybe<Scalars['JSON']['output']>;
  total?: Maybe<Scalars['Float']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};


export type OrderActsArgs = {
  filters?: InputMaybe<ActFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OrderLeadsArgs = {
  filters?: InputMaybe<LeadFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OrderLinesArgs = {
  filters?: InputMaybe<OrderLineFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OrderSalesArgs = {
  filters?: InputMaybe<SaleFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type OrderSheirutpendsArgs = {
  filters?: InputMaybe<SheirutpendFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type OrderEntity = {
  __typename?: 'OrderEntity';
  attributes?: Maybe<Order>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type OrderEntityResponse = {
  __typename?: 'OrderEntityResponse';
  data?: Maybe<OrderEntity>;
};

export type OrderEntityResponseCollection = {
  __typename?: 'OrderEntityResponseCollection';
  data: Array<OrderEntity>;
  meta: ResponseCollectionMeta;
};

export type OrderFiltersInput = {
  acts?: InputMaybe<ActFiltersInput>;
  and?: InputMaybe<Array<InputMaybe<OrderFiltersInput>>>;
  archived?: InputMaybe<BooleanFilterInput>;
  buyerEmail?: InputMaybe<StringFilterInput>;
  buyerName?: InputMaybe<StringFilterInput>;
  buyerPhone?: InputMaybe<StringFilterInput>;
  buyer_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  currencyCode?: InputMaybe<StringFilterInput>;
  customerRef?: InputMaybe<StringFilterInput>;
  deliveryAddress?: InputMaybe<JsonFilterInput>;
  deliveryPreference?: InputMaybe<StringFilterInput>;
  displayNumber?: InputMaybe<StringFilterInput>;
  expiresAt?: InputMaybe<DateTimeFilterInput>;
  externalId?: InputMaybe<StringFilterInput>;
  fulfilledAt?: InputMaybe<DateTimeFilterInput>;
  fulfillmentPending?: InputMaybe<BooleanFilterInput>;
  holder?: InputMaybe<UsersPermissionsUserFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  leads?: InputMaybe<LeadFiltersInput>;
  lines?: InputMaybe<OrderLineFiltersInput>;
  locale?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<OrderFiltersInput>;
  note?: InputMaybe<StringFilterInput>;
  or?: InputMaybe<Array<InputMaybe<OrderFiltersInput>>>;
  oversold?: InputMaybe<BooleanFilterInput>;
  paidAt?: InputMaybe<DateTimeFilterInput>;
  paymentMethod?: InputMaybe<StringFilterInput>;
  paymentRef?: InputMaybe<StringFilterInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  publicTokenHash?: InputMaybe<StringFilterInput>;
  ref?: InputMaybe<StringFilterInput>;
  requestedDate?: InputMaybe<DateTimeFilterInput>;
  sales?: InputMaybe<SaleFiltersInput>;
  sheirutpends?: InputMaybe<SheirutpendFiltersInput>;
  shippedAt?: InputMaybe<DateTimeFilterInput>;
  shipping?: InputMaybe<JsonFilterInput>;
  source?: InputMaybe<StringFilterInput>;
  status?: InputMaybe<StringFilterInput>;
  stockMoves?: InputMaybe<JsonFilterInput>;
  total?: InputMaybe<FloatFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type OrderInput = {
  acts?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  buyerEmail?: InputMaybe<Scalars['String']['input']>;
  buyerName?: InputMaybe<Scalars['String']['input']>;
  buyerPhone?: InputMaybe<Scalars['String']['input']>;
  buyer_user?: InputMaybe<Scalars['ID']['input']>;
  currencyCode?: InputMaybe<Scalars['String']['input']>;
  customerRef?: InputMaybe<Scalars['String']['input']>;
  deliveryAddress?: InputMaybe<Scalars['JSON']['input']>;
  deliveryPreference?: InputMaybe<Enum_Order_Deliverypreference>;
  displayNumber?: InputMaybe<Scalars['String']['input']>;
  expiresAt?: InputMaybe<Scalars['DateTime']['input']>;
  externalId?: InputMaybe<Scalars['String']['input']>;
  fulfilledAt?: InputMaybe<Scalars['DateTime']['input']>;
  fulfillmentPending?: InputMaybe<Scalars['Boolean']['input']>;
  holder?: InputMaybe<Scalars['ID']['input']>;
  leads?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  lines?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  locale?: InputMaybe<Scalars['String']['input']>;
  note?: InputMaybe<Scalars['String']['input']>;
  oversold?: InputMaybe<Scalars['Boolean']['input']>;
  paidAt?: InputMaybe<Scalars['DateTime']['input']>;
  paymentMethod?: InputMaybe<Scalars['String']['input']>;
  paymentRef?: InputMaybe<Scalars['String']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  publicTokenHash?: InputMaybe<Scalars['String']['input']>;
  ref?: InputMaybe<Scalars['String']['input']>;
  requestedDate?: InputMaybe<Scalars['DateTime']['input']>;
  sales?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sheirutpends?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  shippedAt?: InputMaybe<Scalars['DateTime']['input']>;
  shipping?: InputMaybe<Scalars['JSON']['input']>;
  source?: InputMaybe<Enum_Order_Source>;
  status?: InputMaybe<Enum_Order_Status>;
  stockMoves?: InputMaybe<Scalars['JSON']['input']>;
  total?: InputMaybe<Scalars['Float']['input']>;
};

export type OrderLine = {
  __typename?: 'OrderLine';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  currencyCode?: Maybe<Scalars['String']['output']>;
  discount?: Maybe<Scalars['Float']['output']>;
  imageUrlSnapshot?: Maybe<Scalars['String']['output']>;
  lineTotal?: Maybe<Scalars['Float']['output']>;
  listPrice?: Maybe<Scalars['Float']['output']>;
  matanot: MatanotEntityResponse;
  nameSnapshot?: Maybe<Scalars['String']['output']>;
  note?: Maybe<Scalars['String']['output']>;
  optionLabelSnapshot?: Maybe<Scalars['String']['output']>;
  order: OrderEntityResponse;
  position?: Maybe<Scalars['Int']['output']>;
  promotion?: Maybe<PromotionEntityResponse>;
  quantity: Scalars['Float']['output'];
  skuSnapshot?: Maybe<Scalars['String']['output']>;
  unitPrice?: Maybe<Scalars['Float']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  variant?: Maybe<ProductVariantEntityResponse>;
};

export type OrderLineEntity = {
  __typename?: 'OrderLineEntity';
  attributes?: Maybe<OrderLine>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type OrderLineEntityResponse = {
  __typename?: 'OrderLineEntityResponse';
  data?: Maybe<OrderLineEntity>;
};

export type OrderLineEntityResponseCollection = {
  __typename?: 'OrderLineEntityResponseCollection';
  data: Array<OrderLineEntity>;
  meta: ResponseCollectionMeta;
};

export type OrderLineFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<OrderLineFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  currencyCode?: InputMaybe<StringFilterInput>;
  discount?: InputMaybe<FloatFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  imageUrlSnapshot?: InputMaybe<StringFilterInput>;
  lineTotal?: InputMaybe<FloatFilterInput>;
  listPrice?: InputMaybe<FloatFilterInput>;
  matanot?: InputMaybe<MatanotFiltersInput>;
  nameSnapshot?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<OrderLineFiltersInput>;
  note?: InputMaybe<StringFilterInput>;
  optionLabelSnapshot?: InputMaybe<StringFilterInput>;
  or?: InputMaybe<Array<InputMaybe<OrderLineFiltersInput>>>;
  order?: InputMaybe<OrderFiltersInput>;
  position?: InputMaybe<IntFilterInput>;
  promotion?: InputMaybe<PromotionFiltersInput>;
  quantity?: InputMaybe<FloatFilterInput>;
  skuSnapshot?: InputMaybe<StringFilterInput>;
  unitPrice?: InputMaybe<FloatFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  variant?: InputMaybe<ProductVariantFiltersInput>;
};

export type OrderLineInput = {
  currencyCode?: InputMaybe<Scalars['String']['input']>;
  discount?: InputMaybe<Scalars['Float']['input']>;
  imageUrlSnapshot?: InputMaybe<Scalars['String']['input']>;
  lineTotal?: InputMaybe<Scalars['Float']['input']>;
  listPrice?: InputMaybe<Scalars['Float']['input']>;
  matanot?: InputMaybe<Scalars['ID']['input']>;
  nameSnapshot?: InputMaybe<Scalars['String']['input']>;
  note?: InputMaybe<Scalars['String']['input']>;
  optionLabelSnapshot?: InputMaybe<Scalars['String']['input']>;
  order?: InputMaybe<Scalars['ID']['input']>;
  position?: InputMaybe<Scalars['Int']['input']>;
  promotion?: InputMaybe<Scalars['ID']['input']>;
  quantity?: InputMaybe<Scalars['Float']['input']>;
  skuSnapshot?: InputMaybe<Scalars['String']['input']>;
  unitPrice?: InputMaybe<Scalars['Float']['input']>;
  variant?: InputMaybe<Scalars['ID']['input']>;
};

export type OrderLineRelationResponseCollection = {
  __typename?: 'OrderLineRelationResponseCollection';
  data: Array<OrderLineEntity>;
};

export type OrderRelationResponseCollection = {
  __typename?: 'OrderRelationResponseCollection';
  data: Array<OrderEntity>;
};

export type Outreach = {
  __typename?: 'Outreach';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  from?: Maybe<UsersPermissionsUserEntityResponse>;
  inviteResult?: Maybe<Scalars['String']['output']>;
  kind: Enum_Outreach_Kind;
  note?: Maybe<Scalars['String']['output']>;
  noteByAi?: Maybe<Scalars['Boolean']['output']>;
  openMashaabimIds?: Maybe<Scalars['JSON']['output']>;
  openMissionIds?: Maybe<Scalars['JSON']['output']>;
  project?: Maybe<ProjectEntityResponse>;
  respondedAt?: Maybe<Scalars['DateTime']['output']>;
  sentAt?: Maybe<Scalars['DateTime']['output']>;
  status?: Maybe<Enum_Outreach_Status>;
  to?: Maybe<UsersPermissionsUserEntityResponse>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type OutreachEntity = {
  __typename?: 'OutreachEntity';
  attributes?: Maybe<Outreach>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type OutreachEntityResponse = {
  __typename?: 'OutreachEntityResponse';
  data?: Maybe<OutreachEntity>;
};

export type OutreachEntityResponseCollection = {
  __typename?: 'OutreachEntityResponseCollection';
  data: Array<OutreachEntity>;
  meta: ResponseCollectionMeta;
};

export type OutreachFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<OutreachFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  from?: InputMaybe<UsersPermissionsUserFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  inviteResult?: InputMaybe<StringFilterInput>;
  kind?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<OutreachFiltersInput>;
  note?: InputMaybe<StringFilterInput>;
  noteByAi?: InputMaybe<BooleanFilterInput>;
  openMashaabimIds?: InputMaybe<JsonFilterInput>;
  openMissionIds?: InputMaybe<JsonFilterInput>;
  or?: InputMaybe<Array<InputMaybe<OutreachFiltersInput>>>;
  project?: InputMaybe<ProjectFiltersInput>;
  respondedAt?: InputMaybe<DateTimeFilterInput>;
  sentAt?: InputMaybe<DateTimeFilterInput>;
  status?: InputMaybe<StringFilterInput>;
  to?: InputMaybe<UsersPermissionsUserFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type OutreachInput = {
  from?: InputMaybe<Scalars['ID']['input']>;
  inviteResult?: InputMaybe<Scalars['String']['input']>;
  kind?: InputMaybe<Enum_Outreach_Kind>;
  note?: InputMaybe<Scalars['String']['input']>;
  noteByAi?: InputMaybe<Scalars['Boolean']['input']>;
  openMashaabimIds?: InputMaybe<Scalars['JSON']['input']>;
  openMissionIds?: InputMaybe<Scalars['JSON']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  respondedAt?: InputMaybe<Scalars['DateTime']['input']>;
  sentAt?: InputMaybe<Scalars['DateTime']['input']>;
  status?: InputMaybe<Enum_Outreach_Status>;
  to?: InputMaybe<Scalars['ID']['input']>;
};

export type OutreachRelationResponseCollection = {
  __typename?: 'OutreachRelationResponseCollection';
  data: Array<OutreachEntity>;
};

export type Pagination = {
  __typename?: 'Pagination';
  page: Scalars['Int']['output'];
  pageCount: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
};

export type PaginationArg = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
  start?: InputMaybe<Scalars['Int']['input']>;
};

export type Partof = {
  __typename?: 'Partof';
  acts?: Maybe<ActRelationResponseCollection>;
  askms?: Maybe<AskmRelationResponseCollection>;
  asks?: Maybe<AskRelationResponseCollection>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  default?: Maybe<Scalars['Boolean']['output']>;
  finiapruvals?: Maybe<FiniapruvalRelationResponseCollection>;
  forums?: Maybe<ForumRelationResponseCollection>;
  maaps?: Maybe<MaapRelationResponseCollection>;
  mashabetahaliches?: Maybe<MashabetahalichRelationResponseCollection>;
  matanot?: Maybe<MatanotEntityResponse>;
  matanot_recipe_missions?: Maybe<MatanotRecipeMissionRelationResponseCollection>;
  matanots?: Maybe<MatanotRelationResponseCollection>;
  mesimabetahaliches?: Maybe<MesimabetahalichRelationResponseCollection>;
  open_mashaabims?: Maybe<OpenMashaabimRelationResponseCollection>;
  open_missions?: Maybe<OpenMissionRelationResponseCollection>;
  pendms?: Maybe<PendmRelationResponseCollection>;
  pmashes?: Maybe<PmashRelationResponseCollection>;
  ratson?: Maybe<RatsonEntityResponse>;
  sheirut_fulfillments?: Maybe<SheirutFulfillmentRelationResponseCollection>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};


export type PartofActsArgs = {
  filters?: InputMaybe<ActFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PartofAskmsArgs = {
  filters?: InputMaybe<AskmFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PartofAsksArgs = {
  filters?: InputMaybe<AskFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PartofFiniapruvalsArgs = {
  filters?: InputMaybe<FiniapruvalFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PartofForumsArgs = {
  filters?: InputMaybe<ForumFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PartofMaapsArgs = {
  filters?: InputMaybe<MaapFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PartofMashabetahalichesArgs = {
  filters?: InputMaybe<MashabetahalichFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PartofMatanot_Recipe_MissionsArgs = {
  filters?: InputMaybe<MatanotRecipeMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PartofMatanotsArgs = {
  filters?: InputMaybe<MatanotFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PartofMesimabetahalichesArgs = {
  filters?: InputMaybe<MesimabetahalichFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PartofOpen_MashaabimsArgs = {
  filters?: InputMaybe<OpenMashaabimFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PartofOpen_MissionsArgs = {
  filters?: InputMaybe<OpenMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PartofPendmsArgs = {
  filters?: InputMaybe<PendmFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PartofPmashesArgs = {
  filters?: InputMaybe<PmashFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PartofSheirut_FulfillmentsArgs = {
  filters?: InputMaybe<SheirutFulfillmentFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type PartofEntity = {
  __typename?: 'PartofEntity';
  attributes?: Maybe<Partof>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type PartofEntityResponse = {
  __typename?: 'PartofEntityResponse';
  data?: Maybe<PartofEntity>;
};

export type PartofEntityResponseCollection = {
  __typename?: 'PartofEntityResponseCollection';
  data: Array<PartofEntity>;
  meta: ResponseCollectionMeta;
};

export type PartofFiltersInput = {
  acts?: InputMaybe<ActFiltersInput>;
  and?: InputMaybe<Array<InputMaybe<PartofFiltersInput>>>;
  askms?: InputMaybe<AskmFiltersInput>;
  asks?: InputMaybe<AskFiltersInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  default?: InputMaybe<BooleanFilterInput>;
  finiapruvals?: InputMaybe<FiniapruvalFiltersInput>;
  forums?: InputMaybe<ForumFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  maaps?: InputMaybe<MaapFiltersInput>;
  mashabetahaliches?: InputMaybe<MashabetahalichFiltersInput>;
  matanot?: InputMaybe<MatanotFiltersInput>;
  matanot_recipe_missions?: InputMaybe<MatanotRecipeMissionFiltersInput>;
  matanots?: InputMaybe<MatanotFiltersInput>;
  mesimabetahaliches?: InputMaybe<MesimabetahalichFiltersInput>;
  not?: InputMaybe<PartofFiltersInput>;
  open_mashaabims?: InputMaybe<OpenMashaabimFiltersInput>;
  open_missions?: InputMaybe<OpenMissionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<PartofFiltersInput>>>;
  pendms?: InputMaybe<PendmFiltersInput>;
  pmashes?: InputMaybe<PmashFiltersInput>;
  ratson?: InputMaybe<RatsonFiltersInput>;
  sheirut_fulfillments?: InputMaybe<SheirutFulfillmentFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type PartofInput = {
  acts?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  askms?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  asks?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  default?: InputMaybe<Scalars['Boolean']['input']>;
  finiapruvals?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  forums?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  maaps?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  mashabetahaliches?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  matanot?: InputMaybe<Scalars['ID']['input']>;
  matanot_recipe_missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  matanots?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  mesimabetahaliches?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  open_mashaabims?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  open_missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pendms?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pmashes?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  ratson?: InputMaybe<Scalars['ID']['input']>;
  sheirut_fulfillments?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type PartofRelationResponseCollection = {
  __typename?: 'PartofRelationResponseCollection';
  data: Array<PartofEntity>;
};

export type Pendm = {
  __typename?: 'Pendm';
  acts?: Maybe<ActRelationResponseCollection>;
  archived?: Maybe<Scalars['Boolean']['output']>;
  baseRate?: Maybe<Scalars['Float']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  dates?: Maybe<Scalars['DateTime']['output']>;
  descrip?: Maybe<Scalars['String']['output']>;
  diun?: Maybe<Array<Maybe<ComponentProjectsVots>>>;
  dormancyDays?: Maybe<Scalars['Int']['output']>;
  entryCurrency?: Maybe<Scalars['String']['output']>;
  entryRate?: Maybe<Scalars['Float']['output']>;
  forums?: Maybe<ForumRelationResponseCollection>;
  hearotMeyuchadot?: Maybe<Scalars['String']['output']>;
  howMeny?: Maybe<Scalars['Long']['output']>;
  isLast?: Maybe<Scalars['Boolean']['output']>;
  isMust?: Maybe<Scalars['Boolean']['output']>;
  isYesod?: Maybe<Scalars['Boolean']['output']>;
  isglobal?: Maybe<Scalars['Boolean']['output']>;
  iskvua?: Maybe<Scalars['Boolean']['output']>;
  isshift?: Maybe<Scalars['Boolean']['output']>;
  location?: Maybe<ComponentNewLocation>;
  matanot_recipe_missions?: Maybe<MatanotRecipeMissionRelationResponseCollection>;
  mission?: Maybe<MissionEntityResponse>;
  name?: Maybe<Scalars['String']['output']>;
  nego?: Maybe<Array<Maybe<ComponentNewNego>>>;
  negopendmissions?: Maybe<NegopendmissionRelationResponseCollection>;
  noofhours?: Maybe<Scalars['Float']['output']>;
  open_mission?: Maybe<OpenMissionEntityResponse>;
  partofs?: Maybe<PartofRelationResponseCollection>;
  pendingInvites?: Maybe<Scalars['JSON']['output']>;
  perhour?: Maybe<Scalars['Float']['output']>;
  privatlinks?: Maybe<Scalars['String']['output']>;
  project?: Maybe<ProjectEntityResponse>;
  publicklinks?: Maybe<Scalars['String']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  rishon?: Maybe<UsersPermissionsUserEntityResponse>;
  rishonves?: Maybe<UsersPermissionsUserRelationResponseCollection>;
  skills?: Maybe<SkillRelationResponseCollection>;
  sqadualed?: Maybe<Scalars['DateTime']['output']>;
  stipendCostShare?: Maybe<Scalars['Float']['output']>;
  stipendFunder?: Maybe<UsersPermissionsUserEntityResponse>;
  stipendMode?: Maybe<Enum_Pendm_Stipendmode>;
  stipendRate?: Maybe<Scalars['Float']['output']>;
  tafkidims?: Maybe<TafkidimRelationResponseCollection>;
  timegrama?: Maybe<TimegramaEntityResponse>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users?: Maybe<Array<Maybe<ComponentProjectsPendmnego>>>;
  vallues?: Maybe<VallueRelationResponseCollection>;
  work_ways?: Maybe<WorkWayRelationResponseCollection>;
};


export type PendmActsArgs = {
  filters?: InputMaybe<ActFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PendmDiunArgs = {
  filters?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PendmForumsArgs = {
  filters?: InputMaybe<ForumFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PendmMatanot_Recipe_MissionsArgs = {
  filters?: InputMaybe<MatanotRecipeMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PendmNegoArgs = {
  filters?: InputMaybe<ComponentNewNegoFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PendmNegopendmissionsArgs = {
  filters?: InputMaybe<NegopendmissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PendmPartofsArgs = {
  filters?: InputMaybe<PartofFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PendmRishonvesArgs = {
  filters?: InputMaybe<UsersPermissionsUserFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PendmSkillsArgs = {
  filters?: InputMaybe<SkillFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PendmTafkidimsArgs = {
  filters?: InputMaybe<TafkidimFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PendmUsersArgs = {
  filters?: InputMaybe<ComponentProjectsPendmnegoFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PendmValluesArgs = {
  filters?: InputMaybe<VallueFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PendmWork_WaysArgs = {
  filters?: InputMaybe<WorkWayFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type PendmEntity = {
  __typename?: 'PendmEntity';
  attributes?: Maybe<Pendm>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type PendmEntityResponse = {
  __typename?: 'PendmEntityResponse';
  data?: Maybe<PendmEntity>;
};

export type PendmEntityResponseCollection = {
  __typename?: 'PendmEntityResponseCollection';
  data: Array<PendmEntity>;
  meta: ResponseCollectionMeta;
};

export type PendmFiltersInput = {
  acts?: InputMaybe<ActFiltersInput>;
  and?: InputMaybe<Array<InputMaybe<PendmFiltersInput>>>;
  archived?: InputMaybe<BooleanFilterInput>;
  baseRate?: InputMaybe<FloatFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  dates?: InputMaybe<DateTimeFilterInput>;
  descrip?: InputMaybe<StringFilterInput>;
  diun?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  dormancyDays?: InputMaybe<IntFilterInput>;
  entryCurrency?: InputMaybe<StringFilterInput>;
  entryRate?: InputMaybe<FloatFilterInput>;
  forums?: InputMaybe<ForumFiltersInput>;
  hearotMeyuchadot?: InputMaybe<StringFilterInput>;
  howMeny?: InputMaybe<LongFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  isLast?: InputMaybe<BooleanFilterInput>;
  isMust?: InputMaybe<BooleanFilterInput>;
  isYesod?: InputMaybe<BooleanFilterInput>;
  isglobal?: InputMaybe<BooleanFilterInput>;
  iskvua?: InputMaybe<BooleanFilterInput>;
  isshift?: InputMaybe<BooleanFilterInput>;
  location?: InputMaybe<ComponentNewLocationFiltersInput>;
  matanot_recipe_missions?: InputMaybe<MatanotRecipeMissionFiltersInput>;
  mission?: InputMaybe<MissionFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  nego?: InputMaybe<ComponentNewNegoFiltersInput>;
  negopendmissions?: InputMaybe<NegopendmissionFiltersInput>;
  noofhours?: InputMaybe<FloatFilterInput>;
  not?: InputMaybe<PendmFiltersInput>;
  open_mission?: InputMaybe<OpenMissionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<PendmFiltersInput>>>;
  partofs?: InputMaybe<PartofFiltersInput>;
  pendingInvites?: InputMaybe<JsonFilterInput>;
  perhour?: InputMaybe<FloatFilterInput>;
  privatlinks?: InputMaybe<StringFilterInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  publicklinks?: InputMaybe<StringFilterInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  rishon?: InputMaybe<UsersPermissionsUserFiltersInput>;
  rishonves?: InputMaybe<UsersPermissionsUserFiltersInput>;
  skills?: InputMaybe<SkillFiltersInput>;
  sqadualed?: InputMaybe<DateTimeFilterInput>;
  stipendCostShare?: InputMaybe<FloatFilterInput>;
  stipendFunder?: InputMaybe<UsersPermissionsUserFiltersInput>;
  stipendMode?: InputMaybe<StringFilterInput>;
  stipendRate?: InputMaybe<FloatFilterInput>;
  tafkidims?: InputMaybe<TafkidimFiltersInput>;
  timegrama?: InputMaybe<TimegramaFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users?: InputMaybe<ComponentProjectsPendmnegoFiltersInput>;
  vallues?: InputMaybe<VallueFiltersInput>;
  work_ways?: InputMaybe<WorkWayFiltersInput>;
};

export type PendmInput = {
  acts?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  baseRate?: InputMaybe<Scalars['Float']['input']>;
  dates?: InputMaybe<Scalars['DateTime']['input']>;
  descrip?: InputMaybe<Scalars['String']['input']>;
  diun?: InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>;
  dormancyDays?: InputMaybe<Scalars['Int']['input']>;
  entryCurrency?: InputMaybe<Scalars['String']['input']>;
  entryRate?: InputMaybe<Scalars['Float']['input']>;
  forums?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  hearotMeyuchadot?: InputMaybe<Scalars['String']['input']>;
  howMeny?: InputMaybe<Scalars['Long']['input']>;
  isLast?: InputMaybe<Scalars['Boolean']['input']>;
  isMust?: InputMaybe<Scalars['Boolean']['input']>;
  isYesod?: InputMaybe<Scalars['Boolean']['input']>;
  isglobal?: InputMaybe<Scalars['Boolean']['input']>;
  iskvua?: InputMaybe<Scalars['Boolean']['input']>;
  isshift?: InputMaybe<Scalars['Boolean']['input']>;
  location?: InputMaybe<ComponentNewLocationInput>;
  matanot_recipe_missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  mission?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  nego?: InputMaybe<Array<InputMaybe<ComponentNewNegoInput>>>;
  negopendmissions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  noofhours?: InputMaybe<Scalars['Float']['input']>;
  open_mission?: InputMaybe<Scalars['ID']['input']>;
  partofs?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pendingInvites?: InputMaybe<Scalars['JSON']['input']>;
  perhour?: InputMaybe<Scalars['Float']['input']>;
  privatlinks?: InputMaybe<Scalars['String']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  publicklinks?: InputMaybe<Scalars['String']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  rishon?: InputMaybe<Scalars['ID']['input']>;
  rishonves?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  skills?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sqadualed?: InputMaybe<Scalars['DateTime']['input']>;
  stipendCostShare?: InputMaybe<Scalars['Float']['input']>;
  stipendFunder?: InputMaybe<Scalars['ID']['input']>;
  stipendMode?: InputMaybe<Enum_Pendm_Stipendmode>;
  stipendRate?: InputMaybe<Scalars['Float']['input']>;
  tafkidims?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  timegrama?: InputMaybe<Scalars['ID']['input']>;
  users?: InputMaybe<Array<InputMaybe<ComponentProjectsPendmnegoInput>>>;
  vallues?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  work_ways?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type PendmRelationResponseCollection = {
  __typename?: 'PendmRelationResponseCollection';
  data: Array<PendmEntity>;
};

export type Pgisha = {
  __typename?: 'Pgisha';
  archived?: Maybe<Scalars['Boolean']['output']>;
  available?: Maybe<Scalars['Boolean']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  desc?: Maybe<Scalars['String']['output']>;
  forum?: Maybe<ForumEntityResponse>;
  guests?: Maybe<Scalars['JSON']['output']>;
  isLive?: Maybe<Scalars['Boolean']['output']>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<PgishaRelationResponseCollection>;
  meeting?: Maybe<Array<Maybe<ComponentNewMeeting>>>;
  meetingStartedAt?: Maybe<Scalars['DateTime']['output']>;
  name?: Maybe<Scalars['String']['output']>;
  pendingStart?: Maybe<Scalars['Boolean']['output']>;
  pgishauserpends?: Maybe<PgishauserpendRelationResponseCollection>;
  pgishausers?: Maybe<PgishauserRelationResponseCollection>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  set?: Maybe<Scalars['Boolean']['output']>;
  startRequestedAt?: Maybe<Scalars['DateTime']['output']>;
  startRequestedBy?: Maybe<UsersPermissionsUserEntityResponse>;
  startedBy?: Maybe<UsersPermissionsUserEntityResponse>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  videoLink?: Maybe<Scalars['String']['output']>;
};


export type PgishaLocalizationsArgs = {
  filters?: InputMaybe<PgishaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PgishaMeetingArgs = {
  filters?: InputMaybe<ComponentNewMeetingFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PgishaPgishauserpendsArgs = {
  filters?: InputMaybe<PgishauserpendFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PgishaPgishausersArgs = {
  filters?: InputMaybe<PgishauserFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type PgishaEntity = {
  __typename?: 'PgishaEntity';
  attributes?: Maybe<Pgisha>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type PgishaEntityResponse = {
  __typename?: 'PgishaEntityResponse';
  data?: Maybe<PgishaEntity>;
};

export type PgishaEntityResponseCollection = {
  __typename?: 'PgishaEntityResponseCollection';
  data: Array<PgishaEntity>;
  meta: ResponseCollectionMeta;
};

export type PgishaFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<PgishaFiltersInput>>>;
  archived?: InputMaybe<BooleanFilterInput>;
  available?: InputMaybe<BooleanFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  desc?: InputMaybe<StringFilterInput>;
  forum?: InputMaybe<ForumFiltersInput>;
  guests?: InputMaybe<JsonFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  isLive?: InputMaybe<BooleanFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<PgishaFiltersInput>;
  meeting?: InputMaybe<ComponentNewMeetingFiltersInput>;
  meetingStartedAt?: InputMaybe<DateTimeFilterInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<PgishaFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<PgishaFiltersInput>>>;
  pendingStart?: InputMaybe<BooleanFilterInput>;
  pgishauserpends?: InputMaybe<PgishauserpendFiltersInput>;
  pgishausers?: InputMaybe<PgishauserFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  set?: InputMaybe<BooleanFilterInput>;
  startRequestedAt?: InputMaybe<DateTimeFilterInput>;
  startRequestedBy?: InputMaybe<UsersPermissionsUserFiltersInput>;
  startedBy?: InputMaybe<UsersPermissionsUserFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  videoLink?: InputMaybe<StringFilterInput>;
};

export type PgishaInput = {
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  available?: InputMaybe<Scalars['Boolean']['input']>;
  desc?: InputMaybe<Scalars['String']['input']>;
  forum?: InputMaybe<Scalars['ID']['input']>;
  guests?: InputMaybe<Scalars['JSON']['input']>;
  isLive?: InputMaybe<Scalars['Boolean']['input']>;
  meeting?: InputMaybe<Array<InputMaybe<ComponentNewMeetingInput>>>;
  meetingStartedAt?: InputMaybe<Scalars['DateTime']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  pendingStart?: InputMaybe<Scalars['Boolean']['input']>;
  pgishauserpends?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pgishausers?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  set?: InputMaybe<Scalars['Boolean']['input']>;
  startRequestedAt?: InputMaybe<Scalars['DateTime']['input']>;
  startRequestedBy?: InputMaybe<Scalars['ID']['input']>;
  startedBy?: InputMaybe<Scalars['ID']['input']>;
  videoLink?: InputMaybe<Scalars['String']['input']>;
};

export type PgishaRelationResponseCollection = {
  __typename?: 'PgishaRelationResponseCollection';
  data: Array<PgishaEntity>;
};

export type Pgishauser = {
  __typename?: 'Pgishauser';
  available?: Maybe<Scalars['Boolean']['output']>;
  availableUntil?: Maybe<Scalars['DateTime']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  pgishas?: Maybe<PgishaRelationResponseCollection>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  readyForStart?: Maybe<Scalars['Boolean']['output']>;
  uid: Scalars['String']['output'];
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
};


export type PgishauserPgishasArgs = {
  filters?: InputMaybe<PgishaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type PgishauserEntity = {
  __typename?: 'PgishauserEntity';
  attributes?: Maybe<Pgishauser>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type PgishauserEntityResponse = {
  __typename?: 'PgishauserEntityResponse';
  data?: Maybe<PgishauserEntity>;
};

export type PgishauserEntityResponseCollection = {
  __typename?: 'PgishauserEntityResponseCollection';
  data: Array<PgishauserEntity>;
  meta: ResponseCollectionMeta;
};

export type PgishauserFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<PgishauserFiltersInput>>>;
  available?: InputMaybe<BooleanFilterInput>;
  availableUntil?: InputMaybe<DateTimeFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  not?: InputMaybe<PgishauserFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<PgishauserFiltersInput>>>;
  pgishas?: InputMaybe<PgishaFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  readyForStart?: InputMaybe<BooleanFilterInput>;
  uid?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type PgishauserInput = {
  available?: InputMaybe<Scalars['Boolean']['input']>;
  availableUntil?: InputMaybe<Scalars['DateTime']['input']>;
  pgishas?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  readyForStart?: InputMaybe<Scalars['Boolean']['input']>;
  uid?: InputMaybe<Scalars['String']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
};

export type PgishauserRelationResponseCollection = {
  __typename?: 'PgishauserRelationResponseCollection';
  data: Array<PgishauserEntity>;
};

export type Pgishauserpend = {
  __typename?: 'Pgishauserpend';
  approved?: Maybe<Scalars['Boolean']['output']>;
  archived?: Maybe<Scalars['Boolean']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  pgisha?: Maybe<PgishaEntityResponse>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
};

export type PgishauserpendEntity = {
  __typename?: 'PgishauserpendEntity';
  attributes?: Maybe<Pgishauserpend>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type PgishauserpendEntityResponse = {
  __typename?: 'PgishauserpendEntityResponse';
  data?: Maybe<PgishauserpendEntity>;
};

export type PgishauserpendEntityResponseCollection = {
  __typename?: 'PgishauserpendEntityResponseCollection';
  data: Array<PgishauserpendEntity>;
  meta: ResponseCollectionMeta;
};

export type PgishauserpendFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<PgishauserpendFiltersInput>>>;
  approved?: InputMaybe<BooleanFilterInput>;
  archived?: InputMaybe<BooleanFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  not?: InputMaybe<PgishauserpendFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<PgishauserpendFiltersInput>>>;
  pgisha?: InputMaybe<PgishaFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type PgishauserpendInput = {
  approved?: InputMaybe<Scalars['Boolean']['input']>;
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  pgisha?: InputMaybe<Scalars['ID']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
};

export type PgishauserpendRelationResponseCollection = {
  __typename?: 'PgishauserpendRelationResponseCollection';
  data: Array<PgishauserpendEntity>;
};

export type Pledge = {
  __typename?: 'Pledge';
  amount?: Maybe<Scalars['Float']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  donors?: Maybe<UsersPermissionsUserRelationResponseCollection>;
  expiry?: Maybe<Scalars['DateTime']['output']>;
  matbea?: Maybe<MatbeaEntityResponse>;
  open_missions?: Maybe<OpenMissionRelationResponseCollection>;
  project?: Maybe<ProjectEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  status?: Maybe<Enum_Pledge_Status>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};


export type PledgeDonorsArgs = {
  filters?: InputMaybe<UsersPermissionsUserFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PledgeOpen_MissionsArgs = {
  filters?: InputMaybe<OpenMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type PledgeEntity = {
  __typename?: 'PledgeEntity';
  attributes?: Maybe<Pledge>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type PledgeEntityResponse = {
  __typename?: 'PledgeEntityResponse';
  data?: Maybe<PledgeEntity>;
};

export type PledgeEntityResponseCollection = {
  __typename?: 'PledgeEntityResponseCollection';
  data: Array<PledgeEntity>;
  meta: ResponseCollectionMeta;
};

export type PledgeFiltersInput = {
  amount?: InputMaybe<FloatFilterInput>;
  and?: InputMaybe<Array<InputMaybe<PledgeFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  donors?: InputMaybe<UsersPermissionsUserFiltersInput>;
  expiry?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  matbea?: InputMaybe<MatbeaFiltersInput>;
  not?: InputMaybe<PledgeFiltersInput>;
  open_missions?: InputMaybe<OpenMissionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<PledgeFiltersInput>>>;
  project?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  status?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type PledgeInput = {
  amount?: InputMaybe<Scalars['Float']['input']>;
  donors?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  expiry?: InputMaybe<Scalars['DateTime']['input']>;
  matbea?: InputMaybe<Scalars['ID']['input']>;
  open_missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  project?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  status?: InputMaybe<Enum_Pledge_Status>;
};

export type PledgeRelationResponseCollection = {
  __typename?: 'PledgeRelationResponseCollection';
  data: Array<PledgeEntity>;
};

export type Plugin = {
  __typename?: 'Plugin';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  decision?: Maybe<DecisionEntityResponse>;
  description?: Maybe<Scalars['String']['output']>;
  door?: Maybe<Scalars['String']['output']>;
  icon?: Maybe<Scalars['String']['output']>;
  key: Scalars['String']['output'];
  name: Scalars['String']['output'];
  page: Scalars['String']['output'];
  registeredBy?: Maybe<UsersPermissionsUserEntityResponse>;
  source?: Maybe<Scalars['String']['output']>;
  state: Enum_Plugin_State;
  stateChangedAt?: Maybe<Scalars['DateTime']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type PluginEntity = {
  __typename?: 'PluginEntity';
  attributes?: Maybe<Plugin>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type PluginEntityResponse = {
  __typename?: 'PluginEntityResponse';
  data?: Maybe<PluginEntity>;
};

export type PluginEntityResponseCollection = {
  __typename?: 'PluginEntityResponseCollection';
  data: Array<PluginEntity>;
  meta: ResponseCollectionMeta;
};

export type PluginFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<PluginFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  decision?: InputMaybe<DecisionFiltersInput>;
  description?: InputMaybe<StringFilterInput>;
  door?: InputMaybe<StringFilterInput>;
  icon?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  key?: InputMaybe<StringFilterInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<PluginFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<PluginFiltersInput>>>;
  page?: InputMaybe<StringFilterInput>;
  registeredBy?: InputMaybe<UsersPermissionsUserFiltersInput>;
  source?: InputMaybe<StringFilterInput>;
  state?: InputMaybe<StringFilterInput>;
  stateChangedAt?: InputMaybe<DateTimeFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type PluginInput = {
  decision?: InputMaybe<Scalars['ID']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  door?: InputMaybe<Scalars['String']['input']>;
  icon?: InputMaybe<Scalars['String']['input']>;
  key?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  page?: InputMaybe<Scalars['String']['input']>;
  registeredBy?: InputMaybe<Scalars['ID']['input']>;
  source?: InputMaybe<Scalars['String']['input']>;
  state?: InputMaybe<Enum_Plugin_State>;
  stateChangedAt?: InputMaybe<Scalars['DateTime']['input']>;
};

export type PluginInstall = {
  __typename?: 'PluginInstall';
  changedAt?: Maybe<Scalars['DateTime']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  decision?: Maybe<DecisionEntityResponse>;
  grantedScopes?: Maybe<Scalars['JSON']['output']>;
  installedBy?: Maybe<UsersPermissionsUserEntityResponse>;
  manifest?: Maybe<Scalars['JSON']['output']>;
  pluginKey: Scalars['String']['output'];
  project?: Maybe<ProjectEntityResponse>;
  settings?: Maybe<Scalars['JSON']['output']>;
  state: Enum_Plugininstall_State;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type PluginInstallEntity = {
  __typename?: 'PluginInstallEntity';
  attributes?: Maybe<PluginInstall>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type PluginInstallEntityResponse = {
  __typename?: 'PluginInstallEntityResponse';
  data?: Maybe<PluginInstallEntity>;
};

export type PluginInstallEntityResponseCollection = {
  __typename?: 'PluginInstallEntityResponseCollection';
  data: Array<PluginInstallEntity>;
  meta: ResponseCollectionMeta;
};

export type PluginInstallFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<PluginInstallFiltersInput>>>;
  changedAt?: InputMaybe<DateTimeFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  decision?: InputMaybe<DecisionFiltersInput>;
  grantedScopes?: InputMaybe<JsonFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  installedBy?: InputMaybe<UsersPermissionsUserFiltersInput>;
  manifest?: InputMaybe<JsonFilterInput>;
  not?: InputMaybe<PluginInstallFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<PluginInstallFiltersInput>>>;
  pluginKey?: InputMaybe<StringFilterInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  settings?: InputMaybe<JsonFilterInput>;
  state?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type PluginInstallInput = {
  changedAt?: InputMaybe<Scalars['DateTime']['input']>;
  decision?: InputMaybe<Scalars['ID']['input']>;
  grantedScopes?: InputMaybe<Scalars['JSON']['input']>;
  installedBy?: InputMaybe<Scalars['ID']['input']>;
  manifest?: InputMaybe<Scalars['JSON']['input']>;
  pluginKey?: InputMaybe<Scalars['String']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  settings?: InputMaybe<Scalars['JSON']['input']>;
  state?: InputMaybe<Enum_Plugininstall_State>;
};

export type PluginRecord = {
  __typename?: 'PluginRecord';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  data?: Maybe<Scalars['JSON']['output']>;
  kind: Scalars['String']['output'];
  pluginKey: Scalars['String']['output'];
  project?: Maybe<ProjectEntityResponse>;
  recordId: Scalars['String']['output'];
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  updatedByUser?: Maybe<UsersPermissionsUserEntityResponse>;
};

export type PluginRecordEntity = {
  __typename?: 'PluginRecordEntity';
  attributes?: Maybe<PluginRecord>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type PluginRecordEntityResponse = {
  __typename?: 'PluginRecordEntityResponse';
  data?: Maybe<PluginRecordEntity>;
};

export type PluginRecordEntityResponseCollection = {
  __typename?: 'PluginRecordEntityResponseCollection';
  data: Array<PluginRecordEntity>;
  meta: ResponseCollectionMeta;
};

export type PluginRecordFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<PluginRecordFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  data?: InputMaybe<JsonFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  kind?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<PluginRecordFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<PluginRecordFiltersInput>>>;
  pluginKey?: InputMaybe<StringFilterInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  recordId?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  updatedByUser?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type PluginRecordInput = {
  data?: InputMaybe<Scalars['JSON']['input']>;
  kind?: InputMaybe<Scalars['String']['input']>;
  pluginKey?: InputMaybe<Scalars['String']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  recordId?: InputMaybe<Scalars['String']['input']>;
  updatedByUser?: InputMaybe<Scalars['ID']['input']>;
};

export type Pmash = {
  __typename?: 'Pmash';
  archived: Scalars['Boolean']['output'];
  as_project?: Maybe<ProjectEntityResponse>;
  askm?: Maybe<AskmEntityResponse>;
  backfill?: Maybe<Scalars['JSON']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  cycleSize?: Maybe<Scalars['Int']['output']>;
  descrip?: Maybe<Scalars['String']['output']>;
  diun?: Maybe<Array<Maybe<ComponentProjectsVots>>>;
  dormancyDays?: Maybe<Scalars['Int']['output']>;
  easy?: Maybe<Scalars['Float']['output']>;
  entryCurrency?: Maybe<Scalars['String']['output']>;
  entryRate?: Maybe<Scalars['Float']['output']>;
  forums?: Maybe<ForumRelationResponseCollection>;
  hm?: Maybe<Scalars['Float']['output']>;
  isMaap?: Maybe<Scalars['Boolean']['output']>;
  isMust?: Maybe<Scalars['Boolean']['output']>;
  isSelfProposal?: Maybe<Scalars['Boolean']['output']>;
  isYesod?: Maybe<Scalars['Boolean']['output']>;
  kindOf?: Maybe<Enum_Pmash_Kindof>;
  linkto?: Maybe<Scalars['String']['output']>;
  location?: Maybe<ComponentNewLocation>;
  maap?: Maybe<MaapEntityResponse>;
  mashaabim?: Maybe<MashaabimEntityResponse>;
  mashabetahaliches?: Maybe<MashabetahalichRelationResponseCollection>;
  matanot_recipe_resources?: Maybe<MatanotRecipeResourceRelationResponseCollection>;
  name?: Maybe<Scalars['String']['output']>;
  nego_mashes?: Maybe<NegoMashRelationResponseCollection>;
  negom?: Maybe<Array<Maybe<ComponentNewNegom>>>;
  open_mashaabim?: Maybe<OpenMashaabimEntityResponse>;
  partofs?: Maybe<PartofRelationResponseCollection>;
  pendingInvites?: Maybe<Scalars['JSON']['output']>;
  price?: Maybe<Scalars['Float']['output']>;
  project?: Maybe<ProjectEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  recurring?: Maybe<Scalars['Boolean']['output']>;
  selfProposalUser?: Maybe<UsersPermissionsUserEntityResponse>;
  sheirut_fulfillments?: Maybe<SheirutFulfillmentRelationResponseCollection>;
  spnot?: Maybe<Scalars['String']['output']>;
  sqadualed?: Maybe<Scalars['DateTime']['output']>;
  sqadualedf?: Maybe<Scalars['DateTime']['output']>;
  timegrama?: Maybe<TimegramaEntityResponse>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users?: Maybe<Array<Maybe<ComponentProjectsVots>>>;
};


export type PmashDiunArgs = {
  filters?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PmashForumsArgs = {
  filters?: InputMaybe<ForumFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PmashMashabetahalichesArgs = {
  filters?: InputMaybe<MashabetahalichFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PmashMatanot_Recipe_ResourcesArgs = {
  filters?: InputMaybe<MatanotRecipeResourceFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PmashNego_MashesArgs = {
  filters?: InputMaybe<NegoMashFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PmashNegomArgs = {
  filters?: InputMaybe<ComponentNewNegomFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PmashPartofsArgs = {
  filters?: InputMaybe<PartofFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PmashSheirut_FulfillmentsArgs = {
  filters?: InputMaybe<SheirutFulfillmentFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PmashUsersArgs = {
  filters?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type PmashEntity = {
  __typename?: 'PmashEntity';
  attributes?: Maybe<Pmash>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type PmashEntityResponse = {
  __typename?: 'PmashEntityResponse';
  data?: Maybe<PmashEntity>;
};

export type PmashEntityResponseCollection = {
  __typename?: 'PmashEntityResponseCollection';
  data: Array<PmashEntity>;
  meta: ResponseCollectionMeta;
};

export type PmashFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<PmashFiltersInput>>>;
  archived?: InputMaybe<BooleanFilterInput>;
  as_project?: InputMaybe<ProjectFiltersInput>;
  askm?: InputMaybe<AskmFiltersInput>;
  backfill?: InputMaybe<JsonFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  cycleSize?: InputMaybe<IntFilterInput>;
  descrip?: InputMaybe<StringFilterInput>;
  diun?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  dormancyDays?: InputMaybe<IntFilterInput>;
  easy?: InputMaybe<FloatFilterInput>;
  entryCurrency?: InputMaybe<StringFilterInput>;
  entryRate?: InputMaybe<FloatFilterInput>;
  forums?: InputMaybe<ForumFiltersInput>;
  hm?: InputMaybe<FloatFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  isMaap?: InputMaybe<BooleanFilterInput>;
  isMust?: InputMaybe<BooleanFilterInput>;
  isSelfProposal?: InputMaybe<BooleanFilterInput>;
  isYesod?: InputMaybe<BooleanFilterInput>;
  kindOf?: InputMaybe<StringFilterInput>;
  linkto?: InputMaybe<StringFilterInput>;
  location?: InputMaybe<ComponentNewLocationFiltersInput>;
  maap?: InputMaybe<MaapFiltersInput>;
  mashaabim?: InputMaybe<MashaabimFiltersInput>;
  mashabetahaliches?: InputMaybe<MashabetahalichFiltersInput>;
  matanot_recipe_resources?: InputMaybe<MatanotRecipeResourceFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  nego_mashes?: InputMaybe<NegoMashFiltersInput>;
  negom?: InputMaybe<ComponentNewNegomFiltersInput>;
  not?: InputMaybe<PmashFiltersInput>;
  open_mashaabim?: InputMaybe<OpenMashaabimFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<PmashFiltersInput>>>;
  partofs?: InputMaybe<PartofFiltersInput>;
  pendingInvites?: InputMaybe<JsonFilterInput>;
  price?: InputMaybe<FloatFilterInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  recurring?: InputMaybe<BooleanFilterInput>;
  selfProposalUser?: InputMaybe<UsersPermissionsUserFiltersInput>;
  sheirut_fulfillments?: InputMaybe<SheirutFulfillmentFiltersInput>;
  spnot?: InputMaybe<StringFilterInput>;
  sqadualed?: InputMaybe<DateTimeFilterInput>;
  sqadualedf?: InputMaybe<DateTimeFilterInput>;
  timegrama?: InputMaybe<TimegramaFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users?: InputMaybe<ComponentProjectsVotsFiltersInput>;
};

export type PmashInput = {
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  as_project?: InputMaybe<Scalars['ID']['input']>;
  askm?: InputMaybe<Scalars['ID']['input']>;
  backfill?: InputMaybe<Scalars['JSON']['input']>;
  cycleSize?: InputMaybe<Scalars['Int']['input']>;
  descrip?: InputMaybe<Scalars['String']['input']>;
  diun?: InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>;
  dormancyDays?: InputMaybe<Scalars['Int']['input']>;
  easy?: InputMaybe<Scalars['Float']['input']>;
  entryCurrency?: InputMaybe<Scalars['String']['input']>;
  entryRate?: InputMaybe<Scalars['Float']['input']>;
  forums?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  hm?: InputMaybe<Scalars['Float']['input']>;
  isMaap?: InputMaybe<Scalars['Boolean']['input']>;
  isMust?: InputMaybe<Scalars['Boolean']['input']>;
  isSelfProposal?: InputMaybe<Scalars['Boolean']['input']>;
  isYesod?: InputMaybe<Scalars['Boolean']['input']>;
  kindOf?: InputMaybe<Enum_Pmash_Kindof>;
  linkto?: InputMaybe<Scalars['String']['input']>;
  location?: InputMaybe<ComponentNewLocationInput>;
  maap?: InputMaybe<Scalars['ID']['input']>;
  mashaabim?: InputMaybe<Scalars['ID']['input']>;
  mashabetahaliches?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  matanot_recipe_resources?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  name?: InputMaybe<Scalars['String']['input']>;
  nego_mashes?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  negom?: InputMaybe<Array<InputMaybe<ComponentNewNegomInput>>>;
  open_mashaabim?: InputMaybe<Scalars['ID']['input']>;
  partofs?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pendingInvites?: InputMaybe<Scalars['JSON']['input']>;
  price?: InputMaybe<Scalars['Float']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  recurring?: InputMaybe<Scalars['Boolean']['input']>;
  selfProposalUser?: InputMaybe<Scalars['ID']['input']>;
  sheirut_fulfillments?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  spnot?: InputMaybe<Scalars['String']['input']>;
  sqadualed?: InputMaybe<Scalars['DateTime']['input']>;
  sqadualedf?: InputMaybe<Scalars['DateTime']['input']>;
  timegrama?: InputMaybe<Scalars['ID']['input']>;
  users?: InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>;
};

export type PmashRelationResponseCollection = {
  __typename?: 'PmashRelationResponseCollection';
  data: Array<PmashEntity>;
};

export type Position = {
  __typename?: 'Position';
  aiMeta?: Maybe<Scalars['JSON']['output']>;
  arguments?: Maybe<ArgumentRelationResponseCollection>;
  author?: Maybe<UsersPermissionsUserEntityResponse>;
  authorEmail?: Maybe<Scalars['String']['output']>;
  authorExternalId?: Maybe<Scalars['String']['output']>;
  authorType?: Maybe<Enum_Position_Authortype>;
  clauses?: Maybe<ClauseRelationResponseCollection>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  description?: Maybe<Scalars['String']['output']>;
  heading?: Maybe<Scalars['String']['output']>;
  intensity?: Maybe<Scalars['Int']['output']>;
  isAnchor?: Maybe<Scalars['Boolean']['output']>;
  kind?: Maybe<Enum_Position_Kind>;
  location?: Maybe<Scalars['Float']['output']>;
  negotiation?: Maybe<NegotiationEntityResponse>;
  order?: Maybe<Scalars['Int']['output']>;
  pole?: Maybe<Enum_Position_Pole>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  relativePlacement?: Maybe<Scalars['JSON']['output']>;
  selfPlacement?: Maybe<Scalars['Int']['output']>;
  tags?: Maybe<Scalars['JSON']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  voters?: Maybe<Scalars['JSON']['output']>;
  votes?: Maybe<Scalars['Int']['output']>;
};


export type PositionArgumentsArgs = {
  filters?: InputMaybe<ArgumentFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PositionClausesArgs = {
  filters?: InputMaybe<ClauseFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type PositionEntity = {
  __typename?: 'PositionEntity';
  attributes?: Maybe<Position>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type PositionEntityResponse = {
  __typename?: 'PositionEntityResponse';
  data?: Maybe<PositionEntity>;
};

export type PositionEntityResponseCollection = {
  __typename?: 'PositionEntityResponseCollection';
  data: Array<PositionEntity>;
  meta: ResponseCollectionMeta;
};

export type PositionFiltersInput = {
  aiMeta?: InputMaybe<JsonFilterInput>;
  and?: InputMaybe<Array<InputMaybe<PositionFiltersInput>>>;
  arguments?: InputMaybe<ArgumentFiltersInput>;
  author?: InputMaybe<UsersPermissionsUserFiltersInput>;
  authorEmail?: InputMaybe<StringFilterInput>;
  authorExternalId?: InputMaybe<StringFilterInput>;
  authorType?: InputMaybe<StringFilterInput>;
  clauses?: InputMaybe<ClauseFiltersInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  description?: InputMaybe<StringFilterInput>;
  heading?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  intensity?: InputMaybe<IntFilterInput>;
  isAnchor?: InputMaybe<BooleanFilterInput>;
  kind?: InputMaybe<StringFilterInput>;
  location?: InputMaybe<FloatFilterInput>;
  negotiation?: InputMaybe<NegotiationFiltersInput>;
  not?: InputMaybe<PositionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<PositionFiltersInput>>>;
  order?: InputMaybe<IntFilterInput>;
  pole?: InputMaybe<StringFilterInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  relativePlacement?: InputMaybe<JsonFilterInput>;
  selfPlacement?: InputMaybe<IntFilterInput>;
  tags?: InputMaybe<JsonFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  voters?: InputMaybe<JsonFilterInput>;
  votes?: InputMaybe<IntFilterInput>;
};

export type PositionInput = {
  aiMeta?: InputMaybe<Scalars['JSON']['input']>;
  arguments?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  author?: InputMaybe<Scalars['ID']['input']>;
  authorEmail?: InputMaybe<Scalars['String']['input']>;
  authorExternalId?: InputMaybe<Scalars['String']['input']>;
  authorType?: InputMaybe<Enum_Position_Authortype>;
  clauses?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  description?: InputMaybe<Scalars['String']['input']>;
  heading?: InputMaybe<Scalars['String']['input']>;
  intensity?: InputMaybe<Scalars['Int']['input']>;
  isAnchor?: InputMaybe<Scalars['Boolean']['input']>;
  kind?: InputMaybe<Enum_Position_Kind>;
  location?: InputMaybe<Scalars['Float']['input']>;
  negotiation?: InputMaybe<Scalars['ID']['input']>;
  order?: InputMaybe<Scalars['Int']['input']>;
  pole?: InputMaybe<Enum_Position_Pole>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  relativePlacement?: InputMaybe<Scalars['JSON']['input']>;
  selfPlacement?: InputMaybe<Scalars['Int']['input']>;
  tags?: InputMaybe<Scalars['JSON']['input']>;
  voters?: InputMaybe<Scalars['JSON']['input']>;
  votes?: InputMaybe<Scalars['Int']['input']>;
};

export type PositionRelationResponseCollection = {
  __typename?: 'PositionRelationResponseCollection';
  data: Array<PositionEntity>;
};

export type PricePoint = {
  __typename?: 'PricePoint';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  from: Scalars['DateTime']['output'];
  matanot?: Maybe<MatanotEntityResponse>;
  price?: Maybe<Scalars['Float']['output']>;
  promotion?: Maybe<PromotionEntityResponse>;
  source: Enum_Pricepoint_Source;
  to?: Maybe<Scalars['DateTime']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  variant?: Maybe<ProductVariantEntityResponse>;
};

export type PricePointEntity = {
  __typename?: 'PricePointEntity';
  attributes?: Maybe<PricePoint>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type PricePointEntityResponse = {
  __typename?: 'PricePointEntityResponse';
  data?: Maybe<PricePointEntity>;
};

export type PricePointEntityResponseCollection = {
  __typename?: 'PricePointEntityResponseCollection';
  data: Array<PricePointEntity>;
  meta: ResponseCollectionMeta;
};

export type PricePointFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<PricePointFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  from?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  matanot?: InputMaybe<MatanotFiltersInput>;
  not?: InputMaybe<PricePointFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<PricePointFiltersInput>>>;
  price?: InputMaybe<FloatFilterInput>;
  promotion?: InputMaybe<PromotionFiltersInput>;
  source?: InputMaybe<StringFilterInput>;
  to?: InputMaybe<DateTimeFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  variant?: InputMaybe<ProductVariantFiltersInput>;
};

export type PricePointInput = {
  from?: InputMaybe<Scalars['DateTime']['input']>;
  matanot?: InputMaybe<Scalars['ID']['input']>;
  price?: InputMaybe<Scalars['Float']['input']>;
  promotion?: InputMaybe<Scalars['ID']['input']>;
  source?: InputMaybe<Enum_Pricepoint_Source>;
  to?: InputMaybe<Scalars['DateTime']['input']>;
  variant?: InputMaybe<Scalars['ID']['input']>;
};

export type ProductOption = {
  __typename?: 'ProductOption';
  active?: Maybe<Scalars['Boolean']['output']>;
  archived?: Maybe<Scalars['Boolean']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  key: Scalars['String']['output'];
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<ProductOptionRelationResponseCollection>;
  name: Scalars['String']['output'];
  position?: Maybe<Scalars['Int']['output']>;
  project: ProjectEntityResponse;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  values: Array<Maybe<ComponentShopOptionValue>>;
};


export type ProductOptionLocalizationsArgs = {
  filters?: InputMaybe<ProductOptionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProductOptionValuesArgs = {
  filters?: InputMaybe<ComponentShopOptionValueFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type ProductOptionEntity = {
  __typename?: 'ProductOptionEntity';
  attributes?: Maybe<ProductOption>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type ProductOptionEntityResponse = {
  __typename?: 'ProductOptionEntityResponse';
  data?: Maybe<ProductOptionEntity>;
};

export type ProductOptionEntityResponseCollection = {
  __typename?: 'ProductOptionEntityResponseCollection';
  data: Array<ProductOptionEntity>;
  meta: ResponseCollectionMeta;
};

export type ProductOptionFiltersInput = {
  active?: InputMaybe<BooleanFilterInput>;
  and?: InputMaybe<Array<InputMaybe<ProductOptionFiltersInput>>>;
  archived?: InputMaybe<BooleanFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  key?: InputMaybe<StringFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<ProductOptionFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<ProductOptionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ProductOptionFiltersInput>>>;
  position?: InputMaybe<IntFilterInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  values?: InputMaybe<ComponentShopOptionValueFiltersInput>;
};

export type ProductOptionInput = {
  active?: InputMaybe<Scalars['Boolean']['input']>;
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  key?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  position?: InputMaybe<Scalars['Int']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  values?: InputMaybe<Array<InputMaybe<ComponentShopOptionValueInput>>>;
};

export type ProductOptionRelationResponseCollection = {
  __typename?: 'ProductOptionRelationResponseCollection';
  data: Array<ProductOptionEntity>;
};

export type ProductVariant = {
  __typename?: 'ProductVariant';
  active?: Maybe<Scalars['Boolean']['output']>;
  axisKey: Scalars['String']['output'];
  barcode?: Maybe<Scalars['String']['output']>;
  compareAtPrice?: Maybe<Scalars['Float']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  externalKey?: Maybe<Scalars['String']['output']>;
  matanot: MatanotEntityResponse;
  matanot_recipe_resources?: Maybe<MatanotRecipeResourceRelationResponseCollection>;
  name?: Maybe<Scalars['String']['output']>;
  optionValues: Scalars['JSON']['output'];
  pics?: Maybe<UploadFileRelationResponseCollection>;
  position?: Maybe<Scalars['Int']['output']>;
  price?: Maybe<Scalars['Float']['output']>;
  project: ProjectEntityResponse;
  quant?: Maybe<Scalars['Float']['output']>;
  sales?: Maybe<SaleRelationResponseCollection>;
  sku: Scalars['String']['output'];
  unlimited?: Maybe<Scalars['Boolean']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  weightGrams?: Maybe<Scalars['Int']['output']>;
};


export type ProductVariantMatanot_Recipe_ResourcesArgs = {
  filters?: InputMaybe<MatanotRecipeResourceFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProductVariantPicsArgs = {
  filters?: InputMaybe<UploadFileFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProductVariantSalesArgs = {
  filters?: InputMaybe<SaleFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type ProductVariantEntity = {
  __typename?: 'ProductVariantEntity';
  attributes?: Maybe<ProductVariant>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type ProductVariantEntityResponse = {
  __typename?: 'ProductVariantEntityResponse';
  data?: Maybe<ProductVariantEntity>;
};

export type ProductVariantEntityResponseCollection = {
  __typename?: 'ProductVariantEntityResponseCollection';
  data: Array<ProductVariantEntity>;
  meta: ResponseCollectionMeta;
};

export type ProductVariantFiltersInput = {
  active?: InputMaybe<BooleanFilterInput>;
  and?: InputMaybe<Array<InputMaybe<ProductVariantFiltersInput>>>;
  axisKey?: InputMaybe<StringFilterInput>;
  barcode?: InputMaybe<StringFilterInput>;
  compareAtPrice?: InputMaybe<FloatFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  externalKey?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  matanot?: InputMaybe<MatanotFiltersInput>;
  matanot_recipe_resources?: InputMaybe<MatanotRecipeResourceFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<ProductVariantFiltersInput>;
  optionValues?: InputMaybe<JsonFilterInput>;
  or?: InputMaybe<Array<InputMaybe<ProductVariantFiltersInput>>>;
  position?: InputMaybe<IntFilterInput>;
  price?: InputMaybe<FloatFilterInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  quant?: InputMaybe<FloatFilterInput>;
  sales?: InputMaybe<SaleFiltersInput>;
  sku?: InputMaybe<StringFilterInput>;
  unlimited?: InputMaybe<BooleanFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  weightGrams?: InputMaybe<IntFilterInput>;
};

export type ProductVariantInput = {
  active?: InputMaybe<Scalars['Boolean']['input']>;
  axisKey?: InputMaybe<Scalars['String']['input']>;
  barcode?: InputMaybe<Scalars['String']['input']>;
  compareAtPrice?: InputMaybe<Scalars['Float']['input']>;
  externalKey?: InputMaybe<Scalars['String']['input']>;
  matanot?: InputMaybe<Scalars['ID']['input']>;
  matanot_recipe_resources?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  name?: InputMaybe<Scalars['String']['input']>;
  optionValues?: InputMaybe<Scalars['JSON']['input']>;
  pics?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  position?: InputMaybe<Scalars['Int']['input']>;
  price?: InputMaybe<Scalars['Float']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  quant?: InputMaybe<Scalars['Float']['input']>;
  sales?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sku?: InputMaybe<Scalars['String']['input']>;
  unlimited?: InputMaybe<Scalars['Boolean']['input']>;
  weightGrams?: InputMaybe<Scalars['Int']['input']>;
};

export type ProductVariantRelationResponseCollection = {
  __typename?: 'ProductVariantRelationResponseCollection';
  data: Array<ProductVariantEntity>;
};

export type Project = {
  __typename?: 'Project';
  acts?: Maybe<ActRelationResponseCollection>;
  addHoursManualy?: Maybe<Scalars['Boolean']['output']>;
  api_keys?: Maybe<ApiKeyRelationResponseCollection>;
  askms?: Maybe<AskmRelationResponseCollection>;
  askms_as?: Maybe<AskmRelationResponseCollection>;
  asks?: Maybe<AskRelationResponseCollection>;
  askwants?: Maybe<AskwantRelationResponseCollection>;
  assistant_sessions?: Maybe<AssistantSessionRelationResponseCollection>;
  city?: Maybe<Scalars['String']['output']>;
  codeLicense?: Maybe<Enum_Project_Codelicense>;
  codeLicenseOpenYears?: Maybe<Scalars['Int']['output']>;
  codeLicenseSince?: Maybe<Scalars['DateTime']['output']>;
  countries?: Maybe<CuntryRelationResponseCollection>;
  coverOpening?: Maybe<Scalars['JSON']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  currencyCode?: Maybe<Scalars['String']['output']>;
  deals?: Maybe<DealRelationResponseCollection>;
  decisions?: Maybe<DecisionRelationResponseCollection>;
  deffinitions?: Maybe<DeffinitionRelationResponseCollection>;
  descripFor?: Maybe<Scalars['String']['output']>;
  discordlink?: Maybe<Scalars['String']['output']>;
  dormancyDays?: Maybe<Scalars['Int']['output']>;
  drivelink?: Maybe<Scalars['String']['output']>;
  fblink?: Maybe<Scalars['String']['output']>;
  finiapruvals?: Maybe<FiniapruvalRelationResponseCollection>;
  finnishedM72HForDecline?: Maybe<Scalars['Boolean']['output']>;
  finnishedMAllApruve?: Maybe<Scalars['Boolean']['output']>;
  finnished_missions?: Maybe<FinnishedMissionRelationResponseCollection>;
  formerSlugs?: Maybe<Scalars['String']['output']>;
  forums?: Maybe<ForumRelationResponseCollection>;
  githublink?: Maybe<Scalars['String']['output']>;
  haamadapruvs?: Maybe<HaamadapruvRelationResponseCollection>;
  haamadas?: Maybe<HaamadaRelationResponseCollection>;
  halukas?: Maybe<HalukaRelationResponseCollection>;
  halukas_recive?: Maybe<HalukaRelationResponseCollection>;
  isMachzikim?: Maybe<Scalars['Boolean']['output']>;
  isMachzikimPublik?: Maybe<Scalars['Boolean']['output']>;
  isOt?: Maybe<Scalars['Boolean']['output']>;
  isPlatform?: Maybe<Scalars['Boolean']['output']>;
  joinPolicy?: Maybe<Enum_Project_Joinpolicy>;
  leadSettings?: Maybe<Scalars['JSON']['output']>;
  leads?: Maybe<LeadRelationResponseCollection>;
  linkToWebsite?: Maybe<Scalars['String']['output']>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<ProjectRelationResponseCollection>;
  location?: Maybe<ComponentNewLocation>;
  look?: Maybe<Scalars['JSON']['output']>;
  maaps?: Maybe<MaapRelationResponseCollection>;
  machshirs?: Maybe<MachshirRelationResponseCollection>;
  mashaabims?: Maybe<MashaabimRelationResponseCollection>;
  mashabetahaliches?: Maybe<MashabetahalichRelationResponseCollection>;
  mashabetahaliches_owned?: Maybe<MashabetahalichRelationResponseCollection>;
  matanotofs?: Maybe<MatanotRelationResponseCollection>;
  mesimabetahaliches?: Maybe<MesimabetahalichRelationResponseCollection>;
  missions?: Maybe<MissionRelationResponseCollection>;
  nameKind?: Maybe<Enum_Project_Namekind>;
  newMeMissionOuto72ho?: Maybe<Scalars['Boolean']['output']>;
  newOpenMissionAllApruve?: Maybe<Scalars['Boolean']['output']>;
  newOpenMotoAfter72hoursWithnono?: Maybe<Scalars['Boolean']['output']>;
  newmeOpenAllapruve?: Maybe<Scalars['Boolean']['output']>;
  open_mashaabims?: Maybe<OpenMashaabimRelationResponseCollection>;
  open_missions?: Maybe<OpenMissionRelationResponseCollection>;
  opportunities?: Maybe<OpportunityRelationResponseCollection>;
  outreaches?: Maybe<OutreachRelationResponseCollection>;
  pendms?: Maybe<PendmRelationResponseCollection>;
  pics?: Maybe<UploadFileRelationResponseCollection>;
  pledges?: Maybe<PledgeRelationResponseCollection>;
  pmashes?: Maybe<PmashRelationResponseCollection>;
  pmashes_as?: Maybe<PmashRelationResponseCollection>;
  profilePic?: Maybe<UploadFileEntityResponse>;
  projectName: Scalars['String']['output'];
  project_plan_boards?: Maybe<ProjectPlanBoardRelationResponseCollection>;
  project_repos?: Maybe<ProjectRepoRelationResponseCollection>;
  promoPolicy?: Maybe<Scalars['JSON']['output']>;
  promotions?: Maybe<PromotionRelationResponseCollection>;
  publicDescription?: Maybe<Scalars['String']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  ratson_proposals?: Maybe<RatsonProposalRelationResponseCollection>;
  ratsons_offered?: Maybe<RatsonRelationResponseCollection>;
  resource_bookings?: Maybe<ResourceBookingRelationResponseCollection>;
  restime?: Maybe<Enum_Project_Restime>;
  rikma_events?: Maybe<RikmaEventRelationResponseCollection>;
  rikmashes?: Maybe<RikmashRelationResponseCollection>;
  rikmashes_owned?: Maybe<RikmashRelationResponseCollection>;
  sales?: Maybe<SaleRelationResponseCollection>;
  sales_source?: Maybe<SaleRelationResponseCollection>;
  sheirutpends?: Maybe<SheirutpendRelationResponseCollection>;
  sheiruts?: Maybe<SheirutRelationResponseCollection>;
  sheiruts_sourced?: Maybe<SheirutRelationResponseCollection>;
  shiftCloseOffsetHours?: Maybe<Scalars['Int']['output']>;
  shiftCycleDays?: Maybe<Scalars['Int']['output']>;
  shiftDraftWindowHours?: Maybe<Scalars['Int']['output']>;
  shift_plans?: Maybe<ShiftPlanRelationResponseCollection>;
  shipping?: Maybe<Scalars['JSON']['output']>;
  site_share_contributions?: Maybe<SiteShareContributionRelationResponseCollection>;
  slug?: Maybe<Scalars['String']['output']>;
  space_docs?: Maybe<SpaceDocRelationResponseCollection>;
  spirit?: Maybe<Enum_Project_Spirit>;
  splitRule?: Maybe<Scalars['JSON']['output']>;
  sps?: Maybe<SpRelationResponseCollection>;
  stakes_held?: Maybe<RikmaStakeRelationResponseCollection>;
  stakes_hosted?: Maybe<RikmaStakeRelationResponseCollection>;
  stipendDefaultCostShare?: Maybe<Scalars['Float']['output']>;
  stipendDefaultRate?: Maybe<Scalars['Float']['output']>;
  stipendPolicy?: Maybe<Enum_Project_Stipendpolicy>;
  stipend_payments?: Maybe<StipendPaymentRelationResponseCollection>;
  stipend_pledges?: Maybe<StipendPledgeRelationResponseCollection>;
  stipend_programs?: Maybe<StipendProgramRelationResponseCollection>;
  supportPage?: Maybe<Enum_Project_Supportpage>;
  tafkidims?: Maybe<TafkidimRelationResponseCollection>;
  timeToP?: Maybe<Enum_Project_Timetop>;
  timerOnlyTOrAlsoManuallyF?: Maybe<Scalars['Boolean']['output']>;
  timers?: Maybe<TimerRelationResponseCollection>;
  tosplits?: Maybe<TosplitRelationResponseCollection>;
  totalinyearone?: Maybe<Scalars['Float']['output']>;
  totalinyearsec?: Maybe<Scalars['Float']['output']>;
  totalmaxyearone?: Maybe<Scalars['Float']['output']>;
  totalmaxyearsec?: Maybe<Scalars['Float']['output']>;
  totalminyearone?: Maybe<Scalars['Float']['output']>;
  totalminyearsec?: Maybe<Scalars['Float']['output']>;
  twiterlink?: Maybe<Scalars['String']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  user_1s?: Maybe<UsersPermissionsUserRelationResponseCollection>;
  usersOfP?: Maybe<Array<Maybe<ComponentProjectsUsersOf>>>;
  vallues?: Maybe<VallueRelationResponseCollection>;
  watsapplink?: Maybe<Scalars['String']['output']>;
  welcom_tops?: Maybe<WelcomTopRelationResponseCollection>;
  work_ways?: Maybe<WorkWayRelationResponseCollection>;
  zohars?: Maybe<ZoharRelationResponseCollection>;
};


export type ProjectActsArgs = {
  filters?: InputMaybe<ActFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectApi_KeysArgs = {
  filters?: InputMaybe<ApiKeyFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectAskmsArgs = {
  filters?: InputMaybe<AskmFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectAskms_AsArgs = {
  filters?: InputMaybe<AskmFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectAsksArgs = {
  filters?: InputMaybe<AskFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectAskwantsArgs = {
  filters?: InputMaybe<AskwantFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectAssistant_SessionsArgs = {
  filters?: InputMaybe<AssistantSessionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectCountriesArgs = {
  filters?: InputMaybe<CuntryFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectDealsArgs = {
  filters?: InputMaybe<DealFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectDecisionsArgs = {
  filters?: InputMaybe<DecisionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectDeffinitionsArgs = {
  filters?: InputMaybe<DeffinitionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectFiniapruvalsArgs = {
  filters?: InputMaybe<FiniapruvalFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectFinnished_MissionsArgs = {
  filters?: InputMaybe<FinnishedMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectForumsArgs = {
  filters?: InputMaybe<ForumFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectHaamadapruvsArgs = {
  filters?: InputMaybe<HaamadapruvFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectHaamadasArgs = {
  filters?: InputMaybe<HaamadaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectHalukasArgs = {
  filters?: InputMaybe<HalukaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectHalukas_ReciveArgs = {
  filters?: InputMaybe<HalukaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectLeadsArgs = {
  filters?: InputMaybe<LeadFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectLocalizationsArgs = {
  filters?: InputMaybe<ProjectFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectMaapsArgs = {
  filters?: InputMaybe<MaapFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectMachshirsArgs = {
  filters?: InputMaybe<MachshirFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectMashaabimsArgs = {
  filters?: InputMaybe<MashaabimFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectMashabetahalichesArgs = {
  filters?: InputMaybe<MashabetahalichFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectMashabetahaliches_OwnedArgs = {
  filters?: InputMaybe<MashabetahalichFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectMatanotofsArgs = {
  filters?: InputMaybe<MatanotFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectMesimabetahalichesArgs = {
  filters?: InputMaybe<MesimabetahalichFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectMissionsArgs = {
  filters?: InputMaybe<MissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectOpen_MashaabimsArgs = {
  filters?: InputMaybe<OpenMashaabimFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectOpen_MissionsArgs = {
  filters?: InputMaybe<OpenMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectOpportunitiesArgs = {
  filters?: InputMaybe<OpportunityFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectOutreachesArgs = {
  filters?: InputMaybe<OutreachFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectPendmsArgs = {
  filters?: InputMaybe<PendmFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectPicsArgs = {
  filters?: InputMaybe<UploadFileFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectPledgesArgs = {
  filters?: InputMaybe<PledgeFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectPmashesArgs = {
  filters?: InputMaybe<PmashFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectPmashes_AsArgs = {
  filters?: InputMaybe<PmashFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectProject_Plan_BoardsArgs = {
  filters?: InputMaybe<ProjectPlanBoardFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectProject_ReposArgs = {
  filters?: InputMaybe<ProjectRepoFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectPromotionsArgs = {
  filters?: InputMaybe<PromotionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectRatson_ProposalsArgs = {
  filters?: InputMaybe<RatsonProposalFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectRatsons_OfferedArgs = {
  filters?: InputMaybe<RatsonFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectResource_BookingsArgs = {
  filters?: InputMaybe<ResourceBookingFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectRikma_EventsArgs = {
  filters?: InputMaybe<RikmaEventFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectRikmashesArgs = {
  filters?: InputMaybe<RikmashFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectRikmashes_OwnedArgs = {
  filters?: InputMaybe<RikmashFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectSalesArgs = {
  filters?: InputMaybe<SaleFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectSales_SourceArgs = {
  filters?: InputMaybe<SaleFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectSheirutpendsArgs = {
  filters?: InputMaybe<SheirutpendFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectSheirutsArgs = {
  filters?: InputMaybe<SheirutFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectSheiruts_SourcedArgs = {
  filters?: InputMaybe<SheirutFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectShift_PlansArgs = {
  filters?: InputMaybe<ShiftPlanFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectSite_Share_ContributionsArgs = {
  filters?: InputMaybe<SiteShareContributionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectSpace_DocsArgs = {
  filters?: InputMaybe<SpaceDocFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectSpsArgs = {
  filters?: InputMaybe<SpFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectStakes_HeldArgs = {
  filters?: InputMaybe<RikmaStakeFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectStakes_HostedArgs = {
  filters?: InputMaybe<RikmaStakeFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectStipend_PaymentsArgs = {
  filters?: InputMaybe<StipendPaymentFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectStipend_PledgesArgs = {
  filters?: InputMaybe<StipendPledgeFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectStipend_ProgramsArgs = {
  filters?: InputMaybe<StipendProgramFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectTafkidimsArgs = {
  filters?: InputMaybe<TafkidimFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectTimersArgs = {
  filters?: InputMaybe<TimerFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectTosplitsArgs = {
  filters?: InputMaybe<TosplitFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectUser_1sArgs = {
  filters?: InputMaybe<UsersPermissionsUserFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectUsersOfPArgs = {
  filters?: InputMaybe<ComponentProjectsUsersOfFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectValluesArgs = {
  filters?: InputMaybe<VallueFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectWelcom_TopsArgs = {
  filters?: InputMaybe<WelcomTopFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectWork_WaysArgs = {
  filters?: InputMaybe<WorkWayFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectZoharsArgs = {
  filters?: InputMaybe<ZoharFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type ProjectEntity = {
  __typename?: 'ProjectEntity';
  attributes?: Maybe<Project>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type ProjectEntityResponse = {
  __typename?: 'ProjectEntityResponse';
  data?: Maybe<ProjectEntity>;
};

export type ProjectEntityResponseCollection = {
  __typename?: 'ProjectEntityResponseCollection';
  data: Array<ProjectEntity>;
  meta: ResponseCollectionMeta;
};

export type ProjectFiltersInput = {
  acts?: InputMaybe<ActFiltersInput>;
  addHoursManualy?: InputMaybe<BooleanFilterInput>;
  and?: InputMaybe<Array<InputMaybe<ProjectFiltersInput>>>;
  api_keys?: InputMaybe<ApiKeyFiltersInput>;
  askms?: InputMaybe<AskmFiltersInput>;
  askms_as?: InputMaybe<AskmFiltersInput>;
  asks?: InputMaybe<AskFiltersInput>;
  askwants?: InputMaybe<AskwantFiltersInput>;
  assistant_sessions?: InputMaybe<AssistantSessionFiltersInput>;
  city?: InputMaybe<StringFilterInput>;
  codeLicense?: InputMaybe<StringFilterInput>;
  codeLicenseOpenYears?: InputMaybe<IntFilterInput>;
  codeLicenseSince?: InputMaybe<DateTimeFilterInput>;
  countries?: InputMaybe<CuntryFiltersInput>;
  coverOpening?: InputMaybe<JsonFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  currencyCode?: InputMaybe<StringFilterInput>;
  deals?: InputMaybe<DealFiltersInput>;
  decisions?: InputMaybe<DecisionFiltersInput>;
  deffinitions?: InputMaybe<DeffinitionFiltersInput>;
  descripFor?: InputMaybe<StringFilterInput>;
  discordlink?: InputMaybe<StringFilterInput>;
  dormancyDays?: InputMaybe<IntFilterInput>;
  drivelink?: InputMaybe<StringFilterInput>;
  fblink?: InputMaybe<StringFilterInput>;
  finiapruvals?: InputMaybe<FiniapruvalFiltersInput>;
  finnishedM72HForDecline?: InputMaybe<BooleanFilterInput>;
  finnishedMAllApruve?: InputMaybe<BooleanFilterInput>;
  finnished_missions?: InputMaybe<FinnishedMissionFiltersInput>;
  formerSlugs?: InputMaybe<StringFilterInput>;
  forums?: InputMaybe<ForumFiltersInput>;
  githublink?: InputMaybe<StringFilterInput>;
  haamadapruvs?: InputMaybe<HaamadapruvFiltersInput>;
  haamadas?: InputMaybe<HaamadaFiltersInput>;
  halukas?: InputMaybe<HalukaFiltersInput>;
  halukas_recive?: InputMaybe<HalukaFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  isMachzikim?: InputMaybe<BooleanFilterInput>;
  isMachzikimPublik?: InputMaybe<BooleanFilterInput>;
  isOt?: InputMaybe<BooleanFilterInput>;
  isPlatform?: InputMaybe<BooleanFilterInput>;
  joinPolicy?: InputMaybe<StringFilterInput>;
  leadSettings?: InputMaybe<JsonFilterInput>;
  leads?: InputMaybe<LeadFiltersInput>;
  linkToWebsite?: InputMaybe<StringFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<ProjectFiltersInput>;
  location?: InputMaybe<ComponentNewLocationFiltersInput>;
  look?: InputMaybe<JsonFilterInput>;
  maaps?: InputMaybe<MaapFiltersInput>;
  machshirs?: InputMaybe<MachshirFiltersInput>;
  mashaabims?: InputMaybe<MashaabimFiltersInput>;
  mashabetahaliches?: InputMaybe<MashabetahalichFiltersInput>;
  mashabetahaliches_owned?: InputMaybe<MashabetahalichFiltersInput>;
  matanotofs?: InputMaybe<MatanotFiltersInput>;
  mesimabetahaliches?: InputMaybe<MesimabetahalichFiltersInput>;
  missions?: InputMaybe<MissionFiltersInput>;
  nameKind?: InputMaybe<StringFilterInput>;
  newMeMissionOuto72ho?: InputMaybe<BooleanFilterInput>;
  newOpenMissionAllApruve?: InputMaybe<BooleanFilterInput>;
  newOpenMotoAfter72hoursWithnono?: InputMaybe<BooleanFilterInput>;
  newmeOpenAllapruve?: InputMaybe<BooleanFilterInput>;
  not?: InputMaybe<ProjectFiltersInput>;
  open_mashaabims?: InputMaybe<OpenMashaabimFiltersInput>;
  open_missions?: InputMaybe<OpenMissionFiltersInput>;
  opportunities?: InputMaybe<OpportunityFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ProjectFiltersInput>>>;
  outreaches?: InputMaybe<OutreachFiltersInput>;
  pendms?: InputMaybe<PendmFiltersInput>;
  pledges?: InputMaybe<PledgeFiltersInput>;
  pmashes?: InputMaybe<PmashFiltersInput>;
  pmashes_as?: InputMaybe<PmashFiltersInput>;
  projectName?: InputMaybe<StringFilterInput>;
  project_plan_boards?: InputMaybe<ProjectPlanBoardFiltersInput>;
  project_repos?: InputMaybe<ProjectRepoFiltersInput>;
  promoPolicy?: InputMaybe<JsonFilterInput>;
  promotions?: InputMaybe<PromotionFiltersInput>;
  publicDescription?: InputMaybe<StringFilterInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  ratson_proposals?: InputMaybe<RatsonProposalFiltersInput>;
  ratsons_offered?: InputMaybe<RatsonFiltersInput>;
  resource_bookings?: InputMaybe<ResourceBookingFiltersInput>;
  restime?: InputMaybe<StringFilterInput>;
  rikma_events?: InputMaybe<RikmaEventFiltersInput>;
  rikmashes?: InputMaybe<RikmashFiltersInput>;
  rikmashes_owned?: InputMaybe<RikmashFiltersInput>;
  sales?: InputMaybe<SaleFiltersInput>;
  sales_source?: InputMaybe<SaleFiltersInput>;
  sheirutpends?: InputMaybe<SheirutpendFiltersInput>;
  sheiruts?: InputMaybe<SheirutFiltersInput>;
  sheiruts_sourced?: InputMaybe<SheirutFiltersInput>;
  shiftCloseOffsetHours?: InputMaybe<IntFilterInput>;
  shiftCycleDays?: InputMaybe<IntFilterInput>;
  shiftDraftWindowHours?: InputMaybe<IntFilterInput>;
  shift_plans?: InputMaybe<ShiftPlanFiltersInput>;
  shipping?: InputMaybe<JsonFilterInput>;
  site_share_contributions?: InputMaybe<SiteShareContributionFiltersInput>;
  slug?: InputMaybe<StringFilterInput>;
  space_docs?: InputMaybe<SpaceDocFiltersInput>;
  spirit?: InputMaybe<StringFilterInput>;
  splitRule?: InputMaybe<JsonFilterInput>;
  sps?: InputMaybe<SpFiltersInput>;
  stakes_held?: InputMaybe<RikmaStakeFiltersInput>;
  stakes_hosted?: InputMaybe<RikmaStakeFiltersInput>;
  stipendDefaultCostShare?: InputMaybe<FloatFilterInput>;
  stipendDefaultRate?: InputMaybe<FloatFilterInput>;
  stipendPolicy?: InputMaybe<StringFilterInput>;
  stipend_payments?: InputMaybe<StipendPaymentFiltersInput>;
  stipend_pledges?: InputMaybe<StipendPledgeFiltersInput>;
  stipend_programs?: InputMaybe<StipendProgramFiltersInput>;
  supportPage?: InputMaybe<StringFilterInput>;
  tafkidims?: InputMaybe<TafkidimFiltersInput>;
  timeToP?: InputMaybe<StringFilterInput>;
  timerOnlyTOrAlsoManuallyF?: InputMaybe<BooleanFilterInput>;
  timers?: InputMaybe<TimerFiltersInput>;
  tosplits?: InputMaybe<TosplitFiltersInput>;
  totalinyearone?: InputMaybe<FloatFilterInput>;
  totalinyearsec?: InputMaybe<FloatFilterInput>;
  totalmaxyearone?: InputMaybe<FloatFilterInput>;
  totalmaxyearsec?: InputMaybe<FloatFilterInput>;
  totalminyearone?: InputMaybe<FloatFilterInput>;
  totalminyearsec?: InputMaybe<FloatFilterInput>;
  twiterlink?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  user_1s?: InputMaybe<UsersPermissionsUserFiltersInput>;
  usersOfP?: InputMaybe<ComponentProjectsUsersOfFiltersInput>;
  vallues?: InputMaybe<VallueFiltersInput>;
  watsapplink?: InputMaybe<StringFilterInput>;
  welcom_tops?: InputMaybe<WelcomTopFiltersInput>;
  work_ways?: InputMaybe<WorkWayFiltersInput>;
  zohars?: InputMaybe<ZoharFiltersInput>;
};

export type ProjectInput = {
  acts?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  addHoursManualy?: InputMaybe<Scalars['Boolean']['input']>;
  api_keys?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  askms?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  askms_as?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  asks?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  askwants?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  assistant_sessions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  city?: InputMaybe<Scalars['String']['input']>;
  codeLicense?: InputMaybe<Enum_Project_Codelicense>;
  codeLicenseOpenYears?: InputMaybe<Scalars['Int']['input']>;
  codeLicenseSince?: InputMaybe<Scalars['DateTime']['input']>;
  countries?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  coverOpening?: InputMaybe<Scalars['JSON']['input']>;
  currencyCode?: InputMaybe<Scalars['String']['input']>;
  deals?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  decisions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  deffinitions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  descripFor?: InputMaybe<Scalars['String']['input']>;
  discordlink?: InputMaybe<Scalars['String']['input']>;
  dormancyDays?: InputMaybe<Scalars['Int']['input']>;
  drivelink?: InputMaybe<Scalars['String']['input']>;
  fblink?: InputMaybe<Scalars['String']['input']>;
  finiapruvals?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  finnishedM72HForDecline?: InputMaybe<Scalars['Boolean']['input']>;
  finnishedMAllApruve?: InputMaybe<Scalars['Boolean']['input']>;
  finnished_missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  formerSlugs?: InputMaybe<Scalars['String']['input']>;
  forums?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  githublink?: InputMaybe<Scalars['String']['input']>;
  haamadapruvs?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  haamadas?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  halukas?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  halukas_recive?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  isMachzikim?: InputMaybe<Scalars['Boolean']['input']>;
  isMachzikimPublik?: InputMaybe<Scalars['Boolean']['input']>;
  isOt?: InputMaybe<Scalars['Boolean']['input']>;
  isPlatform?: InputMaybe<Scalars['Boolean']['input']>;
  joinPolicy?: InputMaybe<Enum_Project_Joinpolicy>;
  leadSettings?: InputMaybe<Scalars['JSON']['input']>;
  leads?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  linkToWebsite?: InputMaybe<Scalars['String']['input']>;
  location?: InputMaybe<ComponentNewLocationInput>;
  look?: InputMaybe<Scalars['JSON']['input']>;
  maaps?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  machshirs?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  mashaabims?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  mashabetahaliches?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  mashabetahaliches_owned?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  matanotofs?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  mesimabetahaliches?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  nameKind?: InputMaybe<Enum_Project_Namekind>;
  newMeMissionOuto72ho?: InputMaybe<Scalars['Boolean']['input']>;
  newOpenMissionAllApruve?: InputMaybe<Scalars['Boolean']['input']>;
  newOpenMotoAfter72hoursWithnono?: InputMaybe<Scalars['Boolean']['input']>;
  newmeOpenAllapruve?: InputMaybe<Scalars['Boolean']['input']>;
  open_mashaabims?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  open_missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  opportunities?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  outreaches?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pendms?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pics?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pledges?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pmashes?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pmashes_as?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  profilePic?: InputMaybe<Scalars['ID']['input']>;
  projectName?: InputMaybe<Scalars['String']['input']>;
  project_plan_boards?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  project_repos?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  promoPolicy?: InputMaybe<Scalars['JSON']['input']>;
  promotions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  publicDescription?: InputMaybe<Scalars['String']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  ratson_proposals?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  ratsons_offered?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  resource_bookings?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  restime?: InputMaybe<Enum_Project_Restime>;
  rikma_events?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  rikmashes?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  rikmashes_owned?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sales?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sales_source?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sheirutpends?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sheiruts?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sheiruts_sourced?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  shiftCloseOffsetHours?: InputMaybe<Scalars['Int']['input']>;
  shiftCycleDays?: InputMaybe<Scalars['Int']['input']>;
  shiftDraftWindowHours?: InputMaybe<Scalars['Int']['input']>;
  shift_plans?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  shipping?: InputMaybe<Scalars['JSON']['input']>;
  site_share_contributions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  slug?: InputMaybe<Scalars['String']['input']>;
  space_docs?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  spirit?: InputMaybe<Enum_Project_Spirit>;
  splitRule?: InputMaybe<Scalars['JSON']['input']>;
  sps?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  stakes_held?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  stakes_hosted?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  stipendDefaultCostShare?: InputMaybe<Scalars['Float']['input']>;
  stipendDefaultRate?: InputMaybe<Scalars['Float']['input']>;
  stipendPolicy?: InputMaybe<Enum_Project_Stipendpolicy>;
  stipend_payments?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  stipend_pledges?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  stipend_programs?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  supportPage?: InputMaybe<Enum_Project_Supportpage>;
  tafkidims?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  timeToP?: InputMaybe<Enum_Project_Timetop>;
  timerOnlyTOrAlsoManuallyF?: InputMaybe<Scalars['Boolean']['input']>;
  timers?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  tosplits?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  totalinyearone?: InputMaybe<Scalars['Float']['input']>;
  totalinyearsec?: InputMaybe<Scalars['Float']['input']>;
  totalmaxyearone?: InputMaybe<Scalars['Float']['input']>;
  totalmaxyearsec?: InputMaybe<Scalars['Float']['input']>;
  totalminyearone?: InputMaybe<Scalars['Float']['input']>;
  totalminyearsec?: InputMaybe<Scalars['Float']['input']>;
  twiterlink?: InputMaybe<Scalars['String']['input']>;
  user_1s?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  usersOfP?: InputMaybe<Array<InputMaybe<ComponentProjectsUsersOfInput>>>;
  vallues?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  watsapplink?: InputMaybe<Scalars['String']['input']>;
  welcom_tops?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  work_ways?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  zohars?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type ProjectPlanBoard = {
  __typename?: 'ProjectPlanBoard';
  ai_meta?: Maybe<Scalars['JSON']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  creator?: Maybe<UsersPermissionsUserEntityResponse>;
  descrip?: Maybe<Scalars['String']['output']>;
  expandedAt?: Maybe<Scalars['DateTime']['output']>;
  forums?: Maybe<ForumRelationResponseCollection>;
  items?: Maybe<ProjectPlanItemRelationResponseCollection>;
  order?: Maybe<Scalars['Int']['output']>;
  origin?: Maybe<Enum_Projectplanboard_Origin>;
  project?: Maybe<ProjectEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  rationale?: Maybe<Scalars['String']['output']>;
  revisionNote?: Maybe<Scalars['String']['output']>;
  sourceText?: Maybe<Scalars['String']['output']>;
  status?: Maybe<Enum_Projectplanboard_Status>;
  title: Scalars['String']['output'];
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};


export type ProjectPlanBoardForumsArgs = {
  filters?: InputMaybe<ForumFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ProjectPlanBoardItemsArgs = {
  filters?: InputMaybe<ProjectPlanItemFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type ProjectPlanBoardEntity = {
  __typename?: 'ProjectPlanBoardEntity';
  attributes?: Maybe<ProjectPlanBoard>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type ProjectPlanBoardEntityResponse = {
  __typename?: 'ProjectPlanBoardEntityResponse';
  data?: Maybe<ProjectPlanBoardEntity>;
};

export type ProjectPlanBoardEntityResponseCollection = {
  __typename?: 'ProjectPlanBoardEntityResponseCollection';
  data: Array<ProjectPlanBoardEntity>;
  meta: ResponseCollectionMeta;
};

export type ProjectPlanBoardFiltersInput = {
  ai_meta?: InputMaybe<JsonFilterInput>;
  and?: InputMaybe<Array<InputMaybe<ProjectPlanBoardFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  creator?: InputMaybe<UsersPermissionsUserFiltersInput>;
  descrip?: InputMaybe<StringFilterInput>;
  expandedAt?: InputMaybe<DateTimeFilterInput>;
  forums?: InputMaybe<ForumFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  items?: InputMaybe<ProjectPlanItemFiltersInput>;
  not?: InputMaybe<ProjectPlanBoardFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ProjectPlanBoardFiltersInput>>>;
  order?: InputMaybe<IntFilterInput>;
  origin?: InputMaybe<StringFilterInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  rationale?: InputMaybe<StringFilterInput>;
  revisionNote?: InputMaybe<StringFilterInput>;
  sourceText?: InputMaybe<StringFilterInput>;
  status?: InputMaybe<StringFilterInput>;
  title?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type ProjectPlanBoardInput = {
  ai_meta?: InputMaybe<Scalars['JSON']['input']>;
  creator?: InputMaybe<Scalars['ID']['input']>;
  descrip?: InputMaybe<Scalars['String']['input']>;
  expandedAt?: InputMaybe<Scalars['DateTime']['input']>;
  forums?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  items?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  order?: InputMaybe<Scalars['Int']['input']>;
  origin?: InputMaybe<Enum_Projectplanboard_Origin>;
  project?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  rationale?: InputMaybe<Scalars['String']['input']>;
  revisionNote?: InputMaybe<Scalars['String']['input']>;
  sourceText?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<Enum_Projectplanboard_Status>;
  title?: InputMaybe<Scalars['String']['input']>;
};

export type ProjectPlanBoardRelationResponseCollection = {
  __typename?: 'ProjectPlanBoardRelationResponseCollection';
  data: Array<ProjectPlanBoardEntity>;
};

export type ProjectPlanItem = {
  __typename?: 'ProjectPlanItem';
  board?: Maybe<ProjectPlanBoardEntityResponse>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  createdRef?: Maybe<Scalars['JSON']['output']>;
  descrip?: Maybe<Scalars['String']['output']>;
  existingRef?: Maybe<Scalars['JSON']['output']>;
  imp?: Maybe<Enum_Projectplanitem_Imp>;
  kind: Enum_Projectplanitem_Kind;
  name: Scalars['String']['output'];
  order?: Maybe<Scalars['Int']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  spec?: Maybe<Scalars['JSON']['output']>;
  status?: Maybe<Enum_Projectplanitem_Status>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type ProjectPlanItemEntity = {
  __typename?: 'ProjectPlanItemEntity';
  attributes?: Maybe<ProjectPlanItem>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type ProjectPlanItemEntityResponse = {
  __typename?: 'ProjectPlanItemEntityResponse';
  data?: Maybe<ProjectPlanItemEntity>;
};

export type ProjectPlanItemEntityResponseCollection = {
  __typename?: 'ProjectPlanItemEntityResponseCollection';
  data: Array<ProjectPlanItemEntity>;
  meta: ResponseCollectionMeta;
};

export type ProjectPlanItemFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ProjectPlanItemFiltersInput>>>;
  board?: InputMaybe<ProjectPlanBoardFiltersInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  createdRef?: InputMaybe<JsonFilterInput>;
  descrip?: InputMaybe<StringFilterInput>;
  existingRef?: InputMaybe<JsonFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  imp?: InputMaybe<StringFilterInput>;
  kind?: InputMaybe<StringFilterInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<ProjectPlanItemFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ProjectPlanItemFiltersInput>>>;
  order?: InputMaybe<IntFilterInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  spec?: InputMaybe<JsonFilterInput>;
  status?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type ProjectPlanItemInput = {
  board?: InputMaybe<Scalars['ID']['input']>;
  createdRef?: InputMaybe<Scalars['JSON']['input']>;
  descrip?: InputMaybe<Scalars['String']['input']>;
  existingRef?: InputMaybe<Scalars['JSON']['input']>;
  imp?: InputMaybe<Enum_Projectplanitem_Imp>;
  kind?: InputMaybe<Enum_Projectplanitem_Kind>;
  name?: InputMaybe<Scalars['String']['input']>;
  order?: InputMaybe<Scalars['Int']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  spec?: InputMaybe<Scalars['JSON']['input']>;
  status?: InputMaybe<Enum_Projectplanitem_Status>;
};

export type ProjectPlanItemRelationResponseCollection = {
  __typename?: 'ProjectPlanItemRelationResponseCollection';
  data: Array<ProjectPlanItemEntity>;
};

export type ProjectRelationResponseCollection = {
  __typename?: 'ProjectRelationResponseCollection';
  data: Array<ProjectEntity>;
};

export type ProjectRepo = {
  __typename?: 'ProjectRepo';
  connectedBy?: Maybe<UsersPermissionsUserEntityResponse>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  defaultBranch?: Maybe<Scalars['String']['output']>;
  installationId?: Maybe<Scalars['String']['output']>;
  isPrivate?: Maybe<Scalars['Boolean']['output']>;
  license?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  owner: Scalars['String']['output'];
  project?: Maybe<ProjectEntityResponse>;
  provider?: Maybe<Enum_Projectrepo_Provider>;
  repoId: Scalars['String']['output'];
  status?: Maybe<Enum_Projectrepo_Status>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type ProjectRepoEntity = {
  __typename?: 'ProjectRepoEntity';
  attributes?: Maybe<ProjectRepo>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type ProjectRepoEntityResponse = {
  __typename?: 'ProjectRepoEntityResponse';
  data?: Maybe<ProjectRepoEntity>;
};

export type ProjectRepoEntityResponseCollection = {
  __typename?: 'ProjectRepoEntityResponseCollection';
  data: Array<ProjectRepoEntity>;
  meta: ResponseCollectionMeta;
};

export type ProjectRepoFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ProjectRepoFiltersInput>>>;
  connectedBy?: InputMaybe<UsersPermissionsUserFiltersInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  defaultBranch?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  installationId?: InputMaybe<StringFilterInput>;
  isPrivate?: InputMaybe<BooleanFilterInput>;
  license?: InputMaybe<StringFilterInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<ProjectRepoFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ProjectRepoFiltersInput>>>;
  owner?: InputMaybe<StringFilterInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  provider?: InputMaybe<StringFilterInput>;
  repoId?: InputMaybe<StringFilterInput>;
  status?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type ProjectRepoInput = {
  connectedBy?: InputMaybe<Scalars['ID']['input']>;
  defaultBranch?: InputMaybe<Scalars['String']['input']>;
  installationId?: InputMaybe<Scalars['String']['input']>;
  isPrivate?: InputMaybe<Scalars['Boolean']['input']>;
  license?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  owner?: InputMaybe<Scalars['String']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  provider?: InputMaybe<Enum_Projectrepo_Provider>;
  repoId?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<Enum_Projectrepo_Status>;
};

export type ProjectRepoRelationResponseCollection = {
  __typename?: 'ProjectRepoRelationResponseCollection';
  data: Array<ProjectRepoEntity>;
};

export type Promotion = {
  __typename?: 'Promotion';
  capOrders?: Maybe<Scalars['Int']['output']>;
  capUnits?: Maybe<Scalars['Int']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  currencyCode?: Maybe<Scalars['String']['output']>;
  decision?: Maybe<DecisionEntityResponse>;
  endedReason?: Maybe<Enum_Promotion_Endedreason>;
  endsAt?: Maybe<Scalars['DateTime']['output']>;
  kind: Enum_Promotion_Kind;
  name?: Maybe<Scalars['String']['output']>;
  order_lines?: Maybe<OrderLineRelationResponseCollection>;
  pausedAt?: Maybe<Scalars['DateTime']['output']>;
  pausedBy?: Maybe<UsersPermissionsUserEntityResponse>;
  perOrderMax?: Maybe<Scalars['Int']['output']>;
  project?: Maybe<ProjectEntityResponse>;
  proposedBy?: Maybe<UsersPermissionsUserEntityResponse>;
  rule?: Maybe<Scalars['JSON']['output']>;
  sales?: Maybe<SaleRelationResponseCollection>;
  scope?: Maybe<Scalars['JSON']['output']>;
  startsAt?: Maybe<Scalars['DateTime']['output']>;
  stats?: Maybe<Scalars['JSON']['output']>;
  status: Enum_Promotion_Status;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  usedOrders?: Maybe<Scalars['Int']['output']>;
  usedUnits?: Maybe<Scalars['Float']['output']>;
};


export type PromotionOrder_LinesArgs = {
  filters?: InputMaybe<OrderLineFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type PromotionSalesArgs = {
  filters?: InputMaybe<SaleFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type PromotionEntity = {
  __typename?: 'PromotionEntity';
  attributes?: Maybe<Promotion>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type PromotionEntityResponse = {
  __typename?: 'PromotionEntityResponse';
  data?: Maybe<PromotionEntity>;
};

export type PromotionEntityResponseCollection = {
  __typename?: 'PromotionEntityResponseCollection';
  data: Array<PromotionEntity>;
  meta: ResponseCollectionMeta;
};

export type PromotionFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<PromotionFiltersInput>>>;
  capOrders?: InputMaybe<IntFilterInput>;
  capUnits?: InputMaybe<IntFilterInput>;
  code?: InputMaybe<StringFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  currencyCode?: InputMaybe<StringFilterInput>;
  decision?: InputMaybe<DecisionFiltersInput>;
  endedReason?: InputMaybe<StringFilterInput>;
  endsAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  kind?: InputMaybe<StringFilterInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<PromotionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<PromotionFiltersInput>>>;
  order_lines?: InputMaybe<OrderLineFiltersInput>;
  pausedAt?: InputMaybe<DateTimeFilterInput>;
  pausedBy?: InputMaybe<UsersPermissionsUserFiltersInput>;
  perOrderMax?: InputMaybe<IntFilterInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  proposedBy?: InputMaybe<UsersPermissionsUserFiltersInput>;
  rule?: InputMaybe<JsonFilterInput>;
  sales?: InputMaybe<SaleFiltersInput>;
  scope?: InputMaybe<JsonFilterInput>;
  startsAt?: InputMaybe<DateTimeFilterInput>;
  stats?: InputMaybe<JsonFilterInput>;
  status?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  usedOrders?: InputMaybe<IntFilterInput>;
  usedUnits?: InputMaybe<FloatFilterInput>;
};

export type PromotionInput = {
  capOrders?: InputMaybe<Scalars['Int']['input']>;
  capUnits?: InputMaybe<Scalars['Int']['input']>;
  code?: InputMaybe<Scalars['String']['input']>;
  currencyCode?: InputMaybe<Scalars['String']['input']>;
  decision?: InputMaybe<Scalars['ID']['input']>;
  endedReason?: InputMaybe<Enum_Promotion_Endedreason>;
  endsAt?: InputMaybe<Scalars['DateTime']['input']>;
  kind?: InputMaybe<Enum_Promotion_Kind>;
  name?: InputMaybe<Scalars['String']['input']>;
  order_lines?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pausedAt?: InputMaybe<Scalars['DateTime']['input']>;
  pausedBy?: InputMaybe<Scalars['ID']['input']>;
  perOrderMax?: InputMaybe<Scalars['Int']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  proposedBy?: InputMaybe<Scalars['ID']['input']>;
  rule?: InputMaybe<Scalars['JSON']['input']>;
  sales?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  scope?: InputMaybe<Scalars['JSON']['input']>;
  startsAt?: InputMaybe<Scalars['DateTime']['input']>;
  stats?: InputMaybe<Scalars['JSON']['input']>;
  status?: InputMaybe<Enum_Promotion_Status>;
  usedOrders?: InputMaybe<Scalars['Int']['input']>;
  usedUnits?: InputMaybe<Scalars['Float']['input']>;
};

export type PromotionRelationResponseCollection = {
  __typename?: 'PromotionRelationResponseCollection';
  data: Array<PromotionEntity>;
};

export type ProviderProfile = {
  __typename?: 'ProviderProfile';
  ai_meta?: Maybe<Scalars['JSON']['output']>;
  archived?: Maybe<Scalars['Boolean']['output']>;
  avg_rating?: Maybe<Scalars['Float']['output']>;
  bio_raw?: Maybe<Scalars['String']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  display_name?: Maybe<Scalars['String']['output']>;
  lat?: Maybe<Scalars['Float']['output']>;
  lng?: Maybe<Scalars['Float']['output']>;
  location?: Maybe<ComponentNewLocation>;
  owner_id?: Maybe<Scalars['String']['output']>;
  owner_type?: Maybe<Enum_Providerprofile_Owner_Type>;
  pinecone_id?: Maybe<Scalars['String']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  radius_km?: Maybe<Scalars['Int']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type ProviderProfileEntity = {
  __typename?: 'ProviderProfileEntity';
  attributes?: Maybe<ProviderProfile>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type ProviderProfileEntityResponse = {
  __typename?: 'ProviderProfileEntityResponse';
  data?: Maybe<ProviderProfileEntity>;
};

export type ProviderProfileEntityResponseCollection = {
  __typename?: 'ProviderProfileEntityResponseCollection';
  data: Array<ProviderProfileEntity>;
  meta: ResponseCollectionMeta;
};

export type ProviderProfileFiltersInput = {
  ai_meta?: InputMaybe<JsonFilterInput>;
  and?: InputMaybe<Array<InputMaybe<ProviderProfileFiltersInput>>>;
  archived?: InputMaybe<BooleanFilterInput>;
  avg_rating?: InputMaybe<FloatFilterInput>;
  bio_raw?: InputMaybe<StringFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  display_name?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  lat?: InputMaybe<FloatFilterInput>;
  lng?: InputMaybe<FloatFilterInput>;
  location?: InputMaybe<ComponentNewLocationFiltersInput>;
  not?: InputMaybe<ProviderProfileFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ProviderProfileFiltersInput>>>;
  owner_id?: InputMaybe<StringFilterInput>;
  owner_type?: InputMaybe<StringFilterInput>;
  pinecone_id?: InputMaybe<StringFilterInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  radius_km?: InputMaybe<IntFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type ProviderProfileInput = {
  ai_meta?: InputMaybe<Scalars['JSON']['input']>;
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  avg_rating?: InputMaybe<Scalars['Float']['input']>;
  bio_raw?: InputMaybe<Scalars['String']['input']>;
  display_name?: InputMaybe<Scalars['String']['input']>;
  lat?: InputMaybe<Scalars['Float']['input']>;
  lng?: InputMaybe<Scalars['Float']['input']>;
  location?: InputMaybe<ComponentNewLocationInput>;
  owner_id?: InputMaybe<Scalars['String']['input']>;
  owner_type?: InputMaybe<Enum_Providerprofile_Owner_Type>;
  pinecone_id?: InputMaybe<Scalars['String']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  radius_km?: InputMaybe<Scalars['Int']['input']>;
};

export enum PublicationState {
  Live = 'LIVE',
  Preview = 'PREVIEW'
}

export type Query = {
  __typename?: 'Query';
  act?: Maybe<ActEntityResponse>;
  acts?: Maybe<ActEntityResponseCollection>;
  actt?: Maybe<ActtEntityResponse>;
  actts?: Maybe<ActtEntityResponseCollection>;
  aiKey?: Maybe<AiKeyEntityResponse>;
  aiKeys?: Maybe<AiKeyEntityResponseCollection>;
  amanaAnswer?: Maybe<AmanaAnswerEntityResponse>;
  amanaAnswers?: Maybe<AmanaAnswerEntityResponseCollection>;
  amanaIntention?: Maybe<AmanaIntentionEntityResponse>;
  amanaIntentions?: Maybe<AmanaIntentionEntityResponseCollection>;
  amanaProposal?: Maybe<AmanaProposalEntityResponse>;
  amanaProposals?: Maybe<AmanaProposalEntityResponseCollection>;
  amanaSaying?: Maybe<AmanaSayingEntityResponse>;
  amanaSayings?: Maybe<AmanaSayingEntityResponseCollection>;
  amanaSignature?: Maybe<AmanaSignatureEntityResponse>;
  amanaSignatures?: Maybe<AmanaSignatureEntityResponseCollection>;
  amanaText?: Maybe<AmanaTextEntityResponse>;
  amanaTexts?: Maybe<AmanaTextEntityResponseCollection>;
  amanaVersion?: Maybe<AmanaVersionEntityResponse>;
  amanaVersions?: Maybe<AmanaVersionEntityResponseCollection>;
  apiKey?: Maybe<ApiKeyEntityResponse>;
  apiKeys?: Maybe<ApiKeyEntityResponseCollection>;
  argument?: Maybe<ArgumentEntityResponse>;
  arguments?: Maybe<ArgumentEntityResponseCollection>;
  ask?: Maybe<AskEntityResponse>;
  askm?: Maybe<AskmEntityResponse>;
  askms?: Maybe<AskmEntityResponseCollection>;
  asks?: Maybe<AskEntityResponseCollection>;
  askwant?: Maybe<AskwantEntityResponse>;
  askwants?: Maybe<AskwantEntityResponseCollection>;
  assistantSession?: Maybe<AssistantSessionEntityResponse>;
  assistantSessions?: Maybe<AssistantSessionEntityResponseCollection>;
  bakasha?: Maybe<BakashaEntityResponse>;
  bakashas?: Maybe<BakashaEntityResponseCollection>;
  categories?: Maybe<CategoryEntityResponseCollection>;
  category?: Maybe<CategoryEntityResponse>;
  chezin?: Maybe<ChezinEntityResponse>;
  chezins?: Maybe<ChezinEntityResponseCollection>;
  clause?: Maybe<ClauseEntityResponse>;
  clauses?: Maybe<ClauseEntityResponseCollection>;
  consentEvent?: Maybe<ConsentEventEntityResponse>;
  consentEvents?: Maybe<ConsentEventEntityResponseCollection>;
  contentReport?: Maybe<ContentReportEntityResponse>;
  contentReports?: Maybe<ContentReportEntityResponseCollection>;
  conventionText?: Maybe<ConventionTextEntityResponse>;
  conventionTexts?: Maybe<ConventionTextEntityResponseCollection>;
  cuntries?: Maybe<CuntryEntityResponseCollection>;
  cuntry?: Maybe<CuntryEntityResponse>;
  dea?: Maybe<DeaEntityResponse>;
  deal?: Maybe<DealEntityResponse>;
  deals?: Maybe<DealEntityResponseCollection>;
  deas?: Maybe<DeaEntityResponseCollection>;
  decision?: Maybe<DecisionEntityResponse>;
  decisions?: Maybe<DecisionEntityResponseCollection>;
  deffinition?: Maybe<DeffinitionEntityResponse>;
  deffinitions?: Maybe<DeffinitionEntityResponseCollection>;
  demoRequest?: Maybe<DemoRequestEntityResponse>;
  demoRequests?: Maybe<DemoRequestEntityResponseCollection>;
  discoveryPref?: Maybe<DiscoveryPrefEntityResponse>;
  discoveryPrefs?: Maybe<DiscoveryPrefEntityResponseCollection>;
  eventRegistration?: Maybe<EventRegistrationEntityResponse>;
  eventRegistrations?: Maybe<EventRegistrationEntityResponseCollection>;
  filtertag?: Maybe<FiltertagEntityResponse>;
  filtertags?: Maybe<FiltertagEntityResponseCollection>;
  finiapruval?: Maybe<FiniapruvalEntityResponse>;
  finiapruvals?: Maybe<FiniapruvalEntityResponseCollection>;
  finnishedMission?: Maybe<FinnishedMissionEntityResponse>;
  finnishedMissions?: Maybe<FinnishedMissionEntityResponseCollection>;
  forum?: Maybe<ForumEntityResponse>;
  forumLastSeen?: Maybe<ForumLastSeenEntityResponse>;
  forumLastSeens?: Maybe<ForumLastSeenEntityResponseCollection>;
  forums?: Maybe<ForumEntityResponseCollection>;
  fulfillmentStep?: Maybe<FulfillmentStepEntityResponse>;
  fulfillmentSteps?: Maybe<FulfillmentStepEntityResponseCollection>;
  fxRate?: Maybe<FxRateEntityResponse>;
  fxRates?: Maybe<FxRateEntityResponseCollection>;
  growthProspect?: Maybe<GrowthProspectEntityResponse>;
  growthProspects?: Maybe<GrowthProspectEntityResponseCollection>;
  haamada?: Maybe<HaamadaEntityResponse>;
  haamadapruv?: Maybe<HaamadapruvEntityResponse>;
  haamadapruvs?: Maybe<HaamadapruvEntityResponseCollection>;
  haamadas?: Maybe<HaamadaEntityResponseCollection>;
  haluka?: Maybe<HalukaEntityResponse>;
  halukas?: Maybe<HalukaEntityResponseCollection>;
  hatzaa?: Maybe<HatzaaEntityResponse>;
  hatzaas?: Maybe<HatzaaEntityResponseCollection>;
  hazbaah?: Maybe<HazbaahEntityResponse>;
  hazbaahs?: Maybe<HazbaahEntityResponseCollection>;
  i18NLocale?: Maybe<I18NLocaleEntityResponse>;
  i18NLocales?: Maybe<I18NLocaleEntityResponseCollection>;
  issue?: Maybe<IssueEntityResponse>;
  issues?: Maybe<IssueEntityResponseCollection>;
  lead?: Maybe<LeadEntityResponse>;
  leadActivities?: Maybe<LeadActivityEntityResponseCollection>;
  leadActivity?: Maybe<LeadActivityEntityResponse>;
  leads?: Maybe<LeadEntityResponseCollection>;
  maagad?: Maybe<MaagadEntityResponse>;
  maagadMember?: Maybe<MaagadMemberEntityResponse>;
  maagadMembers?: Maybe<MaagadMemberEntityResponseCollection>;
  maagadOffer?: Maybe<MaagadOfferEntityResponse>;
  maagadOffers?: Maybe<MaagadOfferEntityResponseCollection>;
  maagads?: Maybe<MaagadEntityResponseCollection>;
  maap?: Maybe<MaapEntityResponse>;
  maaps?: Maybe<MaapEntityResponseCollection>;
  machshir?: Maybe<MachshirEntityResponse>;
  machshirs?: Maybe<MachshirEntityResponseCollection>;
  mashaabim?: Maybe<MashaabimEntityResponse>;
  mashaabims?: Maybe<MashaabimEntityResponseCollection>;
  mashabetahalich?: Maybe<MashabetahalichEntityResponse>;
  mashabetahaliches?: Maybe<MashabetahalichEntityResponseCollection>;
  matanot?: Maybe<MatanotEntityResponse>;
  matanotRecipeMission?: Maybe<MatanotRecipeMissionEntityResponse>;
  matanotRecipeMissions?: Maybe<MatanotRecipeMissionEntityResponseCollection>;
  matanotRecipeResource?: Maybe<MatanotRecipeResourceEntityResponse>;
  matanotRecipeResources?: Maybe<MatanotRecipeResourceEntityResponseCollection>;
  matanotpend?: Maybe<MatanotpendEntityResponse>;
  matanotpends?: Maybe<MatanotpendEntityResponseCollection>;
  matanots?: Maybe<MatanotEntityResponseCollection>;
  matbea?: Maybe<MatbeaEntityResponse>;
  matbeas?: Maybe<MatbeaEntityResponseCollection>;
  matchSuggestion?: Maybe<MatchSuggestionEntityResponse>;
  matchSuggestions?: Maybe<MatchSuggestionEntityResponseCollection>;
  me?: Maybe<UsersPermissionsMe>;
  mesimabetahalich?: Maybe<MesimabetahalichEntityResponse>;
  mesimabetahaliches?: Maybe<MesimabetahalichEntityResponseCollection>;
  message?: Maybe<MessageEntityResponse>;
  messages?: Maybe<MessageEntityResponseCollection>;
  mission?: Maybe<MissionEntityResponse>;
  missionOffer?: Maybe<MissionOfferEntityResponse>;
  missionOffers?: Maybe<MissionOfferEntityResponseCollection>;
  missions?: Maybe<MissionEntityResponseCollection>;
  mode?: Maybe<ModeEntityResponse>;
  modes?: Maybe<ModeEntityResponseCollection>;
  monter?: Maybe<MonterEntityResponse>;
  monters?: Maybe<MonterEntityResponseCollection>;
  nego?: Maybe<NegoEntityResponse>;
  negoMash?: Maybe<NegoMashEntityResponse>;
  negoMashes?: Maybe<NegoMashEntityResponseCollection>;
  negopendmission?: Maybe<NegopendmissionEntityResponse>;
  negopendmissions?: Maybe<NegopendmissionEntityResponseCollection>;
  negos?: Maybe<NegoEntityResponseCollection>;
  negotiation?: Maybe<NegotiationEntityResponse>;
  negotiations?: Maybe<NegotiationEntityResponseCollection>;
  noticeDismissal?: Maybe<NoticeDismissalEntityResponse>;
  noticeDismissals?: Maybe<NoticeDismissalEntityResponseCollection>;
  noticePref?: Maybe<NoticePrefEntityResponse>;
  noticePrefs?: Maybe<NoticePrefEntityResponseCollection>;
  openMashaabim?: Maybe<OpenMashaabimEntityResponse>;
  openMashaabims?: Maybe<OpenMashaabimEntityResponseCollection>;
  openMission?: Maybe<OpenMissionEntityResponse>;
  openMissions?: Maybe<OpenMissionEntityResponseCollection>;
  opportunities?: Maybe<OpportunityEntityResponseCollection>;
  opportunity?: Maybe<OpportunityEntityResponse>;
  order?: Maybe<OrderEntityResponse>;
  orderLine?: Maybe<OrderLineEntityResponse>;
  orderLines?: Maybe<OrderLineEntityResponseCollection>;
  orders?: Maybe<OrderEntityResponseCollection>;
  outreach?: Maybe<OutreachEntityResponse>;
  outreaches?: Maybe<OutreachEntityResponseCollection>;
  partof?: Maybe<PartofEntityResponse>;
  partofs?: Maybe<PartofEntityResponseCollection>;
  pendm?: Maybe<PendmEntityResponse>;
  pendms?: Maybe<PendmEntityResponseCollection>;
  pgisha?: Maybe<PgishaEntityResponse>;
  pgishas?: Maybe<PgishaEntityResponseCollection>;
  pgishauser?: Maybe<PgishauserEntityResponse>;
  pgishauserpend?: Maybe<PgishauserpendEntityResponse>;
  pgishauserpends?: Maybe<PgishauserpendEntityResponseCollection>;
  pgishausers?: Maybe<PgishauserEntityResponseCollection>;
  pledge?: Maybe<PledgeEntityResponse>;
  pledges?: Maybe<PledgeEntityResponseCollection>;
  plugin?: Maybe<PluginEntityResponse>;
  pluginInstall?: Maybe<PluginInstallEntityResponse>;
  pluginInstalls?: Maybe<PluginInstallEntityResponseCollection>;
  pluginRecord?: Maybe<PluginRecordEntityResponse>;
  pluginRecords?: Maybe<PluginRecordEntityResponseCollection>;
  plugins?: Maybe<PluginEntityResponseCollection>;
  pmash?: Maybe<PmashEntityResponse>;
  pmashes?: Maybe<PmashEntityResponseCollection>;
  position?: Maybe<PositionEntityResponse>;
  positions?: Maybe<PositionEntityResponseCollection>;
  pricePoint?: Maybe<PricePointEntityResponse>;
  pricePoints?: Maybe<PricePointEntityResponseCollection>;
  productOption?: Maybe<ProductOptionEntityResponse>;
  productOptions?: Maybe<ProductOptionEntityResponseCollection>;
  productVariant?: Maybe<ProductVariantEntityResponse>;
  productVariants?: Maybe<ProductVariantEntityResponseCollection>;
  project?: Maybe<ProjectEntityResponse>;
  projectPlanBoard?: Maybe<ProjectPlanBoardEntityResponse>;
  projectPlanBoards?: Maybe<ProjectPlanBoardEntityResponseCollection>;
  projectPlanItem?: Maybe<ProjectPlanItemEntityResponse>;
  projectPlanItems?: Maybe<ProjectPlanItemEntityResponseCollection>;
  projectRepo?: Maybe<ProjectRepoEntityResponse>;
  projectRepos?: Maybe<ProjectRepoEntityResponseCollection>;
  projects?: Maybe<ProjectEntityResponseCollection>;
  promotion?: Maybe<PromotionEntityResponse>;
  promotions?: Maybe<PromotionEntityResponseCollection>;
  providerProfile?: Maybe<ProviderProfileEntityResponse>;
  providerProfiles?: Maybe<ProviderProfileEntityResponseCollection>;
  ratson?: Maybe<RatsonEntityResponse>;
  ratsonMatchJob?: Maybe<RatsonMatchJobEntityResponse>;
  ratsonMatchJobs?: Maybe<RatsonMatchJobEntityResponseCollection>;
  ratsonProposal?: Maybe<RatsonProposalEntityResponse>;
  ratsonProposals?: Maybe<RatsonProposalEntityResponseCollection>;
  ratsonShare?: Maybe<RatsonShareEntityResponse>;
  ratsonShares?: Maybe<RatsonShareEntityResponseCollection>;
  ratsons?: Maybe<RatsonEntityResponseCollection>;
  resourceBooking?: Maybe<ResourceBookingEntityResponse>;
  resourceBookings?: Maybe<ResourceBookingEntityResponseCollection>;
  richtext?: Maybe<RichtextEntityResponse>;
  richtexts?: Maybe<RichtextEntityResponseCollection>;
  rikmaEvent?: Maybe<RikmaEventEntityResponse>;
  rikmaEvents?: Maybe<RikmaEventEntityResponseCollection>;
  rikmaStake?: Maybe<RikmaStakeEntityResponse>;
  rikmaStakes?: Maybe<RikmaStakeEntityResponseCollection>;
  rikmash?: Maybe<RikmashEntityResponse>;
  rikmashes?: Maybe<RikmashEntityResponseCollection>;
  rosterPeriod?: Maybe<RosterPeriodEntityResponse>;
  rosterPeriods?: Maybe<RosterPeriodEntityResponseCollection>;
  sale?: Maybe<SaleEntityResponse>;
  sales?: Maybe<SaleEntityResponseCollection>;
  sealedEnvelope?: Maybe<SealedEnvelopeEntityResponse>;
  sealedEnvelopes?: Maybe<SealedEnvelopeEntityResponseCollection>;
  seeder?: Maybe<SeederEntityResponse>;
  seeders?: Maybe<SeederEntityResponseCollection>;
  sheirut?: Maybe<SheirutEntityResponse>;
  sheirutFulfillment?: Maybe<SheirutFulfillmentEntityResponse>;
  sheirutFulfillments?: Maybe<SheirutFulfillmentEntityResponseCollection>;
  sheirutnego?: Maybe<SheirutnegoEntityResponse>;
  sheirutnegos?: Maybe<SheirutnegoEntityResponseCollection>;
  sheirutpend?: Maybe<SheirutpendEntityResponse>;
  sheirutpends?: Maybe<SheirutpendEntityResponseCollection>;
  sheiruts?: Maybe<SheirutEntityResponseCollection>;
  shift?: Maybe<ShiftEntityResponse>;
  shiftAssignment?: Maybe<ShiftAssignmentEntityResponse>;
  shiftAssignments?: Maybe<ShiftAssignmentEntityResponseCollection>;
  shiftAvailabilities?: Maybe<ShiftAvailabilityEntityResponseCollection>;
  shiftAvailability?: Maybe<ShiftAvailabilityEntityResponse>;
  shiftPlan?: Maybe<ShiftPlanEntityResponse>;
  shiftPlans?: Maybe<ShiftPlanEntityResponseCollection>;
  shifts?: Maybe<ShiftEntityResponseCollection>;
  sidur?: Maybe<SidurEntityResponse>;
  sidurs?: Maybe<SidurEntityResponseCollection>;
  siteReport?: Maybe<SiteReportEntityResponse>;
  siteReports?: Maybe<SiteReportEntityResponseCollection>;
  siteShareContribution?: Maybe<SiteShareContributionEntityResponse>;
  siteShareContributions?: Maybe<SiteShareContributionEntityResponseCollection>;
  skill?: Maybe<SkillEntityResponse>;
  skills?: Maybe<SkillEntityResponseCollection>;
  solution?: Maybe<SolutionEntityResponse>;
  solutions?: Maybe<SolutionEntityResponseCollection>;
  sp?: Maybe<SpEntityResponse>;
  spaceDoc?: Maybe<SpaceDocEntityResponse>;
  spaceDocs?: Maybe<SpaceDocEntityResponseCollection>;
  sps?: Maybe<SpEntityResponseCollection>;
  stipendPayment?: Maybe<StipendPaymentEntityResponse>;
  stipendPayments?: Maybe<StipendPaymentEntityResponseCollection>;
  stipendPledge?: Maybe<StipendPledgeEntityResponse>;
  stipendPledges?: Maybe<StipendPledgeEntityResponseCollection>;
  stipendProgram?: Maybe<StipendProgramEntityResponse>;
  stipendPrograms?: Maybe<StipendProgramEntityResponseCollection>;
  tafkidim?: Maybe<TafkidimEntityResponse>;
  tafkidims?: Maybe<TafkidimEntityResponseCollection>;
  textTranslation?: Maybe<TextTranslationEntityResponse>;
  textTranslations?: Maybe<TextTranslationEntityResponseCollection>;
  tikunolam?: Maybe<TikunolamEntityResponse>;
  tikunolams?: Maybe<TikunolamEntityResponseCollection>;
  timegrama?: Maybe<TimegramaEntityResponse>;
  timegramas?: Maybe<TimegramaEntityResponseCollection>;
  timer?: Maybe<TimerEntityResponse>;
  timers?: Maybe<TimerEntityResponseCollection>;
  tosplit?: Maybe<TosplitEntityResponse>;
  tosplits?: Maybe<TosplitEntityResponseCollection>;
  translate?: Maybe<TranslateEntityResponse>;
  translates?: Maybe<TranslateEntityResponseCollection>;
  uploadFile?: Maybe<UploadFileEntityResponse>;
  uploadFiles?: Maybe<UploadFileEntityResponseCollection>;
  uploadFolder?: Maybe<UploadFolderEntityResponse>;
  uploadFolders?: Maybe<UploadFolderEntityResponseCollection>;
  userKey?: Maybe<UserKeyEntityResponse>;
  userKeys?: Maybe<UserKeyEntityResponseCollection>;
  usersPermissionsRole?: Maybe<UsersPermissionsRoleEntityResponse>;
  usersPermissionsRoles?: Maybe<UsersPermissionsRoleEntityResponseCollection>;
  usersPermissionsUser?: Maybe<UsersPermissionsUserEntityResponse>;
  usersPermissionsUsers?: Maybe<UsersPermissionsUserEntityResponseCollection>;
  vallue?: Maybe<VallueEntityResponse>;
  vallues?: Maybe<VallueEntityResponseCollection>;
  vote?: Maybe<VoteEntityResponse>;
  votes?: Maybe<VoteEntityResponseCollection>;
  want?: Maybe<WantEntityResponse>;
  wants?: Maybe<WantEntityResponseCollection>;
  welcomTop?: Maybe<WelcomTopEntityResponse>;
  welcomTops?: Maybe<WelcomTopEntityResponseCollection>;
  whatandwhy?: Maybe<WhatandwhyEntityResponse>;
  workWay?: Maybe<WorkWayEntityResponse>;
  workWays?: Maybe<WorkWayEntityResponseCollection>;
  yat?: Maybe<YatEntityResponse>;
  yats?: Maybe<YatEntityResponseCollection>;
  zohar?: Maybe<ZoharEntityResponse>;
  zohars?: Maybe<ZoharEntityResponseCollection>;
};


export type QueryActArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QueryActsArgs = {
  filters?: InputMaybe<ActFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryActtArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryActtsArgs = {
  filters?: InputMaybe<ActtFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryAiKeyArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryAiKeysArgs = {
  filters?: InputMaybe<AiKeyFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryAmanaAnswerArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryAmanaAnswersArgs = {
  filters?: InputMaybe<AmanaAnswerFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryAmanaIntentionArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryAmanaIntentionsArgs = {
  filters?: InputMaybe<AmanaIntentionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryAmanaProposalArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryAmanaProposalsArgs = {
  filters?: InputMaybe<AmanaProposalFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryAmanaSayingArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryAmanaSayingsArgs = {
  filters?: InputMaybe<AmanaSayingFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryAmanaSignatureArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryAmanaSignaturesArgs = {
  filters?: InputMaybe<AmanaSignatureFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryAmanaTextArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryAmanaTextsArgs = {
  filters?: InputMaybe<AmanaTextFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryAmanaVersionArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryAmanaVersionsArgs = {
  filters?: InputMaybe<AmanaVersionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryApiKeyArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryApiKeysArgs = {
  filters?: InputMaybe<ApiKeyFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryArgumentArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryArgumentsArgs = {
  filters?: InputMaybe<ArgumentFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryAskArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryAskmArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryAskmsArgs = {
  filters?: InputMaybe<AskmFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryAsksArgs = {
  filters?: InputMaybe<AskFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryAskwantArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryAskwantsArgs = {
  filters?: InputMaybe<AskwantFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryAssistantSessionArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryAssistantSessionsArgs = {
  filters?: InputMaybe<AssistantSessionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryBakashaArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryBakashasArgs = {
  filters?: InputMaybe<BakashaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryCategoriesArgs = {
  filters?: InputMaybe<CategoryFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryCategoryArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QueryChezinArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QueryChezinsArgs = {
  filters?: InputMaybe<ChezinFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryClauseArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryClausesArgs = {
  filters?: InputMaybe<ClauseFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryConsentEventArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryConsentEventsArgs = {
  filters?: InputMaybe<ConsentEventFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryContentReportArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryContentReportsArgs = {
  filters?: InputMaybe<ContentReportFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryConventionTextArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QueryConventionTextsArgs = {
  filters?: InputMaybe<ConventionTextFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryCuntriesArgs = {
  filters?: InputMaybe<CuntryFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryCuntryArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QueryDeaArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryDealArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryDealsArgs = {
  filters?: InputMaybe<DealFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryDeasArgs = {
  filters?: InputMaybe<DeaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryDecisionArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryDecisionsArgs = {
  filters?: InputMaybe<DecisionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryDeffinitionArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QueryDeffinitionsArgs = {
  filters?: InputMaybe<DeffinitionFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryDemoRequestArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryDemoRequestsArgs = {
  filters?: InputMaybe<DemoRequestFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryDiscoveryPrefArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryDiscoveryPrefsArgs = {
  filters?: InputMaybe<DiscoveryPrefFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryEventRegistrationArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryEventRegistrationsArgs = {
  filters?: InputMaybe<EventRegistrationFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryFiltertagArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QueryFiltertagsArgs = {
  filters?: InputMaybe<FiltertagFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryFiniapruvalArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryFiniapruvalsArgs = {
  filters?: InputMaybe<FiniapruvalFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryFinnishedMissionArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QueryFinnishedMissionsArgs = {
  filters?: InputMaybe<FinnishedMissionFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryForumArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryForumLastSeenArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryForumLastSeensArgs = {
  filters?: InputMaybe<ForumLastSeenFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryForumsArgs = {
  filters?: InputMaybe<ForumFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryFulfillmentStepArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryFulfillmentStepsArgs = {
  filters?: InputMaybe<FulfillmentStepFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryFxRateArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryFxRatesArgs = {
  filters?: InputMaybe<FxRateFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryGrowthProspectArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryGrowthProspectsArgs = {
  filters?: InputMaybe<GrowthProspectFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryHaamadaArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryHaamadapruvArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryHaamadapruvsArgs = {
  filters?: InputMaybe<HaamadapruvFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryHaamadasArgs = {
  filters?: InputMaybe<HaamadaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryHalukaArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QueryHalukasArgs = {
  filters?: InputMaybe<HalukaFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryHatzaaArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryHatzaasArgs = {
  filters?: InputMaybe<HatzaaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryHazbaahArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryHazbaahsArgs = {
  filters?: InputMaybe<HazbaahFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryI18NLocaleArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryI18NLocalesArgs = {
  filters?: InputMaybe<I18NLocaleFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryIssueArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryIssuesArgs = {
  filters?: InputMaybe<IssueFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryLeadArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryLeadActivitiesArgs = {
  filters?: InputMaybe<LeadActivityFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryLeadActivityArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryLeadsArgs = {
  filters?: InputMaybe<LeadFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryMaagadArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryMaagadMemberArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryMaagadMembersArgs = {
  filters?: InputMaybe<MaagadMemberFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryMaagadOfferArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryMaagadOffersArgs = {
  filters?: InputMaybe<MaagadOfferFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryMaagadsArgs = {
  filters?: InputMaybe<MaagadFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryMaapArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QueryMaapsArgs = {
  filters?: InputMaybe<MaapFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryMachshirArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryMachshirsArgs = {
  filters?: InputMaybe<MachshirFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryMashaabimArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QueryMashaabimsArgs = {
  filters?: InputMaybe<MashaabimFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryMashabetahalichArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryMashabetahalichesArgs = {
  filters?: InputMaybe<MashabetahalichFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryMatanotArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QueryMatanotRecipeMissionArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryMatanotRecipeMissionsArgs = {
  filters?: InputMaybe<MatanotRecipeMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryMatanotRecipeResourceArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryMatanotRecipeResourcesArgs = {
  filters?: InputMaybe<MatanotRecipeResourceFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryMatanotpendArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryMatanotpendsArgs = {
  filters?: InputMaybe<MatanotpendFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryMatanotsArgs = {
  filters?: InputMaybe<MatanotFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryMatbeaArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QueryMatbeasArgs = {
  filters?: InputMaybe<MatbeaFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryMatchSuggestionArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryMatchSuggestionsArgs = {
  filters?: InputMaybe<MatchSuggestionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryMesimabetahalichArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryMesimabetahalichesArgs = {
  filters?: InputMaybe<MesimabetahalichFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryMessageArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryMessagesArgs = {
  filters?: InputMaybe<MessageFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryMissionArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QueryMissionOfferArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryMissionOffersArgs = {
  filters?: InputMaybe<MissionOfferFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryMissionsArgs = {
  filters?: InputMaybe<MissionFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryModeArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryModesArgs = {
  filters?: InputMaybe<ModeFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryMonterArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryMontersArgs = {
  filters?: InputMaybe<MonterFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryNegoArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryNegoMashArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryNegoMashesArgs = {
  filters?: InputMaybe<NegoMashFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryNegopendmissionArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryNegopendmissionsArgs = {
  filters?: InputMaybe<NegopendmissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryNegosArgs = {
  filters?: InputMaybe<NegoFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryNegotiationArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryNegotiationsArgs = {
  filters?: InputMaybe<NegotiationFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryNoticeDismissalArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryNoticeDismissalsArgs = {
  filters?: InputMaybe<NoticeDismissalFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryNoticePrefArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryNoticePrefsArgs = {
  filters?: InputMaybe<NoticePrefFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryOpenMashaabimArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QueryOpenMashaabimsArgs = {
  filters?: InputMaybe<OpenMashaabimFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryOpenMissionArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QueryOpenMissionsArgs = {
  filters?: InputMaybe<OpenMissionFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryOpportunitiesArgs = {
  filters?: InputMaybe<OpportunityFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryOpportunityArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryOrderArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryOrderLineArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryOrderLinesArgs = {
  filters?: InputMaybe<OrderLineFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryOrdersArgs = {
  filters?: InputMaybe<OrderFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryOutreachArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryOutreachesArgs = {
  filters?: InputMaybe<OutreachFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryPartofArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryPartofsArgs = {
  filters?: InputMaybe<PartofFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryPendmArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryPendmsArgs = {
  filters?: InputMaybe<PendmFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryPgishaArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QueryPgishasArgs = {
  filters?: InputMaybe<PgishaFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryPgishauserArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryPgishauserpendArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryPgishauserpendsArgs = {
  filters?: InputMaybe<PgishauserpendFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryPgishausersArgs = {
  filters?: InputMaybe<PgishauserFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryPledgeArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryPledgesArgs = {
  filters?: InputMaybe<PledgeFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryPluginArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryPluginInstallArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryPluginInstallsArgs = {
  filters?: InputMaybe<PluginInstallFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryPluginRecordArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryPluginRecordsArgs = {
  filters?: InputMaybe<PluginRecordFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryPluginsArgs = {
  filters?: InputMaybe<PluginFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryPmashArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryPmashesArgs = {
  filters?: InputMaybe<PmashFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryPositionArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryPositionsArgs = {
  filters?: InputMaybe<PositionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryPricePointArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryPricePointsArgs = {
  filters?: InputMaybe<PricePointFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryProductOptionArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QueryProductOptionsArgs = {
  filters?: InputMaybe<ProductOptionFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryProductVariantArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryProductVariantsArgs = {
  filters?: InputMaybe<ProductVariantFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryProjectArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QueryProjectPlanBoardArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryProjectPlanBoardsArgs = {
  filters?: InputMaybe<ProjectPlanBoardFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryProjectPlanItemArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryProjectPlanItemsArgs = {
  filters?: InputMaybe<ProjectPlanItemFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryProjectRepoArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryProjectReposArgs = {
  filters?: InputMaybe<ProjectRepoFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryProjectsArgs = {
  filters?: InputMaybe<ProjectFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryPromotionArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryPromotionsArgs = {
  filters?: InputMaybe<PromotionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryProviderProfileArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryProviderProfilesArgs = {
  filters?: InputMaybe<ProviderProfileFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryRatsonArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QueryRatsonMatchJobArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryRatsonMatchJobsArgs = {
  filters?: InputMaybe<RatsonMatchJobFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryRatsonProposalArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryRatsonProposalsArgs = {
  filters?: InputMaybe<RatsonProposalFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryRatsonShareArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryRatsonSharesArgs = {
  filters?: InputMaybe<RatsonShareFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryRatsonsArgs = {
  filters?: InputMaybe<RatsonFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryResourceBookingArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryResourceBookingsArgs = {
  filters?: InputMaybe<ResourceBookingFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryRichtextArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QueryRichtextsArgs = {
  filters?: InputMaybe<RichtextFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryRikmaEventArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryRikmaEventsArgs = {
  filters?: InputMaybe<RikmaEventFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryRikmaStakeArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryRikmaStakesArgs = {
  filters?: InputMaybe<RikmaStakeFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryRikmashArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryRikmashesArgs = {
  filters?: InputMaybe<RikmashFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryRosterPeriodArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryRosterPeriodsArgs = {
  filters?: InputMaybe<RosterPeriodFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QuerySaleArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QuerySalesArgs = {
  filters?: InputMaybe<SaleFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QuerySealedEnvelopeArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QuerySealedEnvelopesArgs = {
  filters?: InputMaybe<SealedEnvelopeFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QuerySeederArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QuerySeedersArgs = {
  filters?: InputMaybe<SeederFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QuerySheirutArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QuerySheirutFulfillmentArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QuerySheirutFulfillmentsArgs = {
  filters?: InputMaybe<SheirutFulfillmentFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QuerySheirutnegoArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QuerySheirutnegosArgs = {
  filters?: InputMaybe<SheirutnegoFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QuerySheirutpendArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QuerySheirutpendsArgs = {
  filters?: InputMaybe<SheirutpendFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QuerySheirutsArgs = {
  filters?: InputMaybe<SheirutFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryShiftArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryShiftAssignmentArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryShiftAssignmentsArgs = {
  filters?: InputMaybe<ShiftAssignmentFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryShiftAvailabilitiesArgs = {
  filters?: InputMaybe<ShiftAvailabilityFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryShiftAvailabilityArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryShiftPlanArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryShiftPlansArgs = {
  filters?: InputMaybe<ShiftPlanFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryShiftsArgs = {
  filters?: InputMaybe<ShiftFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QuerySidurArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QuerySidursArgs = {
  filters?: InputMaybe<SidurFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QuerySiteReportArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QuerySiteReportsArgs = {
  filters?: InputMaybe<SiteReportFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QuerySiteShareContributionArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QuerySiteShareContributionsArgs = {
  filters?: InputMaybe<SiteShareContributionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QuerySkillArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QuerySkillsArgs = {
  filters?: InputMaybe<SkillFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QuerySolutionArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QuerySolutionsArgs = {
  filters?: InputMaybe<SolutionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QuerySpArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QuerySpaceDocArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QuerySpaceDocsArgs = {
  filters?: InputMaybe<SpaceDocFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QuerySpsArgs = {
  filters?: InputMaybe<SpFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryStipendPaymentArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryStipendPaymentsArgs = {
  filters?: InputMaybe<StipendPaymentFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryStipendPledgeArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryStipendPledgesArgs = {
  filters?: InputMaybe<StipendPledgeFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryStipendProgramArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryStipendProgramsArgs = {
  filters?: InputMaybe<StipendProgramFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryTafkidimArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QueryTafkidimsArgs = {
  filters?: InputMaybe<TafkidimFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryTextTranslationArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryTextTranslationsArgs = {
  filters?: InputMaybe<TextTranslationFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryTikunolamArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QueryTikunolamsArgs = {
  filters?: InputMaybe<TikunolamFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryTimegramaArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryTimegramasArgs = {
  filters?: InputMaybe<TimegramaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryTimerArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QueryTimersArgs = {
  filters?: InputMaybe<TimerFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryTosplitArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QueryTosplitsArgs = {
  filters?: InputMaybe<TosplitFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryTranslateArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryTranslatesArgs = {
  filters?: InputMaybe<TranslateFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryUploadFileArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryUploadFilesArgs = {
  filters?: InputMaybe<UploadFileFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryUploadFolderArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryUploadFoldersArgs = {
  filters?: InputMaybe<UploadFolderFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryUserKeyArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryUserKeysArgs = {
  filters?: InputMaybe<UserKeyFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryUsersPermissionsRoleArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryUsersPermissionsRolesArgs = {
  filters?: InputMaybe<UsersPermissionsRoleFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryUsersPermissionsUserArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryUsersPermissionsUsersArgs = {
  filters?: InputMaybe<UsersPermissionsUserFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryVallueArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QueryValluesArgs = {
  filters?: InputMaybe<VallueFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryVoteArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryVotesArgs = {
  filters?: InputMaybe<VoteFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryWantArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QueryWantsArgs = {
  filters?: InputMaybe<WantFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryWelcomTopArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryWelcomTopsArgs = {
  filters?: InputMaybe<WelcomTopFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryWhatandwhyArgs = {
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QueryWorkWayArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
};


export type QueryWorkWaysArgs = {
  filters?: InputMaybe<WorkWayFiltersInput>;
  locale?: InputMaybe<Scalars['I18NLocaleCode']['input']>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryYatArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryYatsArgs = {
  filters?: InputMaybe<YatFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryZoharArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryZoharsArgs = {
  filters?: InputMaybe<ZoharFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type Ratson = {
  __typename?: 'Ratson';
  access_mode?: Maybe<Enum_Ratson_Access_Mode>;
  age_group?: Maybe<Scalars['String']['output']>;
  aggregation_opt_out?: Maybe<Scalars['Boolean']['output']>;
  ai_meta?: Maybe<Scalars['JSON']['output']>;
  allowJoin?: Maybe<Scalars['Boolean']['output']>;
  assistant_sessions?: Maybe<AssistantSessionRelationResponseCollection>;
  bounti?: Maybe<Scalars['Boolean']['output']>;
  categories?: Maybe<CategoryRelationResponseCollection>;
  chat_forum?: Maybe<ForumEntityResponse>;
  claimed_at?: Maybe<Scalars['DateTime']['output']>;
  consensusRule?: Maybe<Enum_Ratson_Consensusrule>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  derivedComplexMatanot?: Maybe<MatanotEntityResponse>;
  desc?: Maybe<Scalars['String']['output']>;
  entryCurrency?: Maybe<Scalars['String']['output']>;
  entryRate?: Maybe<Scalars['Float']['output']>;
  extracted_missions?: Maybe<Array<Maybe<ComponentNewExtractedMissions>>>;
  extracted_resources?: Maybe<Array<Maybe<ComponentNewExtractedResources>>>;
  finnishDate?: Maybe<Scalars['DateTime']['output']>;
  frequency?: Maybe<Scalars['String']['output']>;
  fulfilled?: Maybe<Scalars['Boolean']['output']>;
  fulfillment_score?: Maybe<Scalars['Float']['output']>;
  guestView?: Maybe<Scalars['Boolean']['output']>;
  isOnline?: Maybe<Scalars['Boolean']['output']>;
  joinDeadline?: Maybe<Scalars['DateTime']['output']>;
  joinKind?: Maybe<Enum_Ratson_Joinkind>;
  language?: Maybe<Scalars['String']['output']>;
  last_matched_at?: Maybe<Scalars['DateTime']['output']>;
  lat?: Maybe<Scalars['Float']['output']>;
  link?: Maybe<Scalars['String']['output']>;
  lng?: Maybe<Scalars['Float']['output']>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<RatsonRelationResponseCollection>;
  location?: Maybe<Array<Maybe<ComponentNewLocation>>>;
  location_hint?: Maybe<Scalars['String']['output']>;
  lockedAt?: Maybe<Scalars['DateTime']['output']>;
  logo?: Maybe<UploadFileEntityResponse>;
  longDes?: Maybe<Scalars['String']['output']>;
  maagad?: Maybe<MaagadEntityResponse>;
  mashaabims?: Maybe<MashaabimRelationResponseCollection>;
  matanots?: Maybe<MatanotRelationResponseCollection>;
  matanots_offered?: Maybe<MatanotRelationResponseCollection>;
  maxJoiners?: Maybe<Scalars['Int']['output']>;
  minJoiners?: Maybe<Scalars['Int']['output']>;
  missions?: Maybe<MissionRelationResponseCollection>;
  name?: Maybe<Scalars['String']['output']>;
  offer_email_lock?: Maybe<Scalars['String']['output']>;
  offer_expires_at?: Maybe<Scalars['DateTime']['output']>;
  offer_link_at?: Maybe<Scalars['DateTime']['output']>;
  offer_recipient_hint?: Maybe<Scalars['String']['output']>;
  offered_by?: Maybe<UsersPermissionsUserEntityResponse>;
  offered_by_project?: Maybe<ProjectEntityResponse>;
  open_mashaabims?: Maybe<OpenMashaabimRelationResponseCollection>;
  open_missions?: Maybe<OpenMissionRelationResponseCollection>;
  partialConsensusFallback?: Maybe<Enum_Ratson_Partialconsensusfallback>;
  pics?: Maybe<UploadFileRelationResponseCollection>;
  pinecone_id?: Maybe<Scalars['String']['output']>;
  pricingTrack?: Maybe<Enum_Ratson_Pricingtrack>;
  process?: Maybe<PartofEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  radius?: Maybe<Scalars['Long']['output']>;
  ratson_match_jobs?: Maybe<RatsonMatchJobRelationResponseCollection>;
  ratson_proposals?: Maybe<RatsonProposalRelationResponseCollection>;
  ratson_shares?: Maybe<RatsonShareRelationResponseCollection>;
  restime?: Maybe<Enum_Ratson_Restime>;
  share_status?: Maybe<Enum_Ratson_Share_Status>;
  sheiruts?: Maybe<SheirutRelationResponseCollection>;
  startDate?: Maybe<Scalars['DateTime']['output']>;
  status_ratson?: Maybe<Enum_Ratson_Status_Ratson>;
  sub_category?: Maybe<Scalars['String']['output']>;
  terms_digest?: Maybe<Scalars['String']['output']>;
  totalbounti?: Maybe<Scalars['Float']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_users?: Maybe<UsersPermissionsUserRelationResponseCollection>;
  vallues?: Maybe<VallueRelationResponseCollection>;
  votes?: Maybe<VoteRelationResponseCollection>;
  willingnessModel?: Maybe<Enum_Ratson_Willingnessmodel>;
};


export type RatsonAssistant_SessionsArgs = {
  filters?: InputMaybe<AssistantSessionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RatsonCategoriesArgs = {
  filters?: InputMaybe<CategoryFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RatsonExtracted_MissionsArgs = {
  filters?: InputMaybe<ComponentNewExtractedMissionsFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RatsonExtracted_ResourcesArgs = {
  filters?: InputMaybe<ComponentNewExtractedResourcesFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RatsonLocalizationsArgs = {
  filters?: InputMaybe<RatsonFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RatsonLocationArgs = {
  filters?: InputMaybe<ComponentNewLocationFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RatsonMashaabimsArgs = {
  filters?: InputMaybe<MashaabimFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RatsonMatanotsArgs = {
  filters?: InputMaybe<MatanotFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RatsonMatanots_OfferedArgs = {
  filters?: InputMaybe<MatanotFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RatsonMissionsArgs = {
  filters?: InputMaybe<MissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RatsonOpen_MashaabimsArgs = {
  filters?: InputMaybe<OpenMashaabimFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RatsonOpen_MissionsArgs = {
  filters?: InputMaybe<OpenMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RatsonPicsArgs = {
  filters?: InputMaybe<UploadFileFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RatsonRatson_Match_JobsArgs = {
  filters?: InputMaybe<RatsonMatchJobFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RatsonRatson_ProposalsArgs = {
  filters?: InputMaybe<RatsonProposalFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RatsonRatson_SharesArgs = {
  filters?: InputMaybe<RatsonShareFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RatsonSheirutsArgs = {
  filters?: InputMaybe<SheirutFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RatsonUsers_Permissions_UsersArgs = {
  filters?: InputMaybe<UsersPermissionsUserFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RatsonValluesArgs = {
  filters?: InputMaybe<VallueFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RatsonVotesArgs = {
  filters?: InputMaybe<VoteFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type RatsonEntity = {
  __typename?: 'RatsonEntity';
  attributes?: Maybe<Ratson>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type RatsonEntityResponse = {
  __typename?: 'RatsonEntityResponse';
  data?: Maybe<RatsonEntity>;
};

export type RatsonEntityResponseCollection = {
  __typename?: 'RatsonEntityResponseCollection';
  data: Array<RatsonEntity>;
  meta: ResponseCollectionMeta;
};

export type RatsonFiltersInput = {
  access_mode?: InputMaybe<StringFilterInput>;
  age_group?: InputMaybe<StringFilterInput>;
  aggregation_opt_out?: InputMaybe<BooleanFilterInput>;
  ai_meta?: InputMaybe<JsonFilterInput>;
  allowJoin?: InputMaybe<BooleanFilterInput>;
  and?: InputMaybe<Array<InputMaybe<RatsonFiltersInput>>>;
  assistant_sessions?: InputMaybe<AssistantSessionFiltersInput>;
  bounti?: InputMaybe<BooleanFilterInput>;
  categories?: InputMaybe<CategoryFiltersInput>;
  chat_forum?: InputMaybe<ForumFiltersInput>;
  claimed_at?: InputMaybe<DateTimeFilterInput>;
  consensusRule?: InputMaybe<StringFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  derivedComplexMatanot?: InputMaybe<MatanotFiltersInput>;
  desc?: InputMaybe<StringFilterInput>;
  entryCurrency?: InputMaybe<StringFilterInput>;
  entryRate?: InputMaybe<FloatFilterInput>;
  extracted_missions?: InputMaybe<ComponentNewExtractedMissionsFiltersInput>;
  extracted_resources?: InputMaybe<ComponentNewExtractedResourcesFiltersInput>;
  finnishDate?: InputMaybe<DateTimeFilterInput>;
  frequency?: InputMaybe<StringFilterInput>;
  fulfilled?: InputMaybe<BooleanFilterInput>;
  fulfillment_score?: InputMaybe<FloatFilterInput>;
  guestView?: InputMaybe<BooleanFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  isOnline?: InputMaybe<BooleanFilterInput>;
  joinDeadline?: InputMaybe<DateTimeFilterInput>;
  joinKind?: InputMaybe<StringFilterInput>;
  language?: InputMaybe<StringFilterInput>;
  last_matched_at?: InputMaybe<DateTimeFilterInput>;
  lat?: InputMaybe<FloatFilterInput>;
  link?: InputMaybe<StringFilterInput>;
  lng?: InputMaybe<FloatFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<RatsonFiltersInput>;
  location?: InputMaybe<ComponentNewLocationFiltersInput>;
  location_hint?: InputMaybe<StringFilterInput>;
  lockedAt?: InputMaybe<DateTimeFilterInput>;
  longDes?: InputMaybe<StringFilterInput>;
  maagad?: InputMaybe<MaagadFiltersInput>;
  mashaabims?: InputMaybe<MashaabimFiltersInput>;
  matanots?: InputMaybe<MatanotFiltersInput>;
  matanots_offered?: InputMaybe<MatanotFiltersInput>;
  maxJoiners?: InputMaybe<IntFilterInput>;
  minJoiners?: InputMaybe<IntFilterInput>;
  missions?: InputMaybe<MissionFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<RatsonFiltersInput>;
  offer_email_lock?: InputMaybe<StringFilterInput>;
  offer_expires_at?: InputMaybe<DateTimeFilterInput>;
  offer_link_at?: InputMaybe<DateTimeFilterInput>;
  offer_recipient_hint?: InputMaybe<StringFilterInput>;
  offered_by?: InputMaybe<UsersPermissionsUserFiltersInput>;
  offered_by_project?: InputMaybe<ProjectFiltersInput>;
  open_mashaabims?: InputMaybe<OpenMashaabimFiltersInput>;
  open_missions?: InputMaybe<OpenMissionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<RatsonFiltersInput>>>;
  partialConsensusFallback?: InputMaybe<StringFilterInput>;
  pinecone_id?: InputMaybe<StringFilterInput>;
  pricingTrack?: InputMaybe<StringFilterInput>;
  process?: InputMaybe<PartofFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  radius?: InputMaybe<LongFilterInput>;
  ratson_match_jobs?: InputMaybe<RatsonMatchJobFiltersInput>;
  ratson_proposals?: InputMaybe<RatsonProposalFiltersInput>;
  ratson_shares?: InputMaybe<RatsonShareFiltersInput>;
  restime?: InputMaybe<StringFilterInput>;
  share_status?: InputMaybe<StringFilterInput>;
  sheiruts?: InputMaybe<SheirutFiltersInput>;
  startDate?: InputMaybe<DateTimeFilterInput>;
  status_ratson?: InputMaybe<StringFilterInput>;
  sub_category?: InputMaybe<StringFilterInput>;
  terms_digest?: InputMaybe<StringFilterInput>;
  totalbounti?: InputMaybe<FloatFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_users?: InputMaybe<UsersPermissionsUserFiltersInput>;
  vallues?: InputMaybe<VallueFiltersInput>;
  votes?: InputMaybe<VoteFiltersInput>;
  willingnessModel?: InputMaybe<StringFilterInput>;
};

export type RatsonInput = {
  access_mode?: InputMaybe<Enum_Ratson_Access_Mode>;
  age_group?: InputMaybe<Scalars['String']['input']>;
  aggregation_opt_out?: InputMaybe<Scalars['Boolean']['input']>;
  ai_meta?: InputMaybe<Scalars['JSON']['input']>;
  allowJoin?: InputMaybe<Scalars['Boolean']['input']>;
  assistant_sessions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  bounti?: InputMaybe<Scalars['Boolean']['input']>;
  categories?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  chat_forum?: InputMaybe<Scalars['ID']['input']>;
  claimed_at?: InputMaybe<Scalars['DateTime']['input']>;
  consensusRule?: InputMaybe<Enum_Ratson_Consensusrule>;
  derivedComplexMatanot?: InputMaybe<Scalars['ID']['input']>;
  desc?: InputMaybe<Scalars['String']['input']>;
  entryCurrency?: InputMaybe<Scalars['String']['input']>;
  entryRate?: InputMaybe<Scalars['Float']['input']>;
  extracted_missions?: InputMaybe<Array<InputMaybe<ComponentNewExtractedMissionsInput>>>;
  extracted_resources?: InputMaybe<Array<InputMaybe<ComponentNewExtractedResourcesInput>>>;
  finnishDate?: InputMaybe<Scalars['DateTime']['input']>;
  frequency?: InputMaybe<Scalars['String']['input']>;
  fulfilled?: InputMaybe<Scalars['Boolean']['input']>;
  fulfillment_score?: InputMaybe<Scalars['Float']['input']>;
  guestView?: InputMaybe<Scalars['Boolean']['input']>;
  isOnline?: InputMaybe<Scalars['Boolean']['input']>;
  joinDeadline?: InputMaybe<Scalars['DateTime']['input']>;
  joinKind?: InputMaybe<Enum_Ratson_Joinkind>;
  language?: InputMaybe<Scalars['String']['input']>;
  last_matched_at?: InputMaybe<Scalars['DateTime']['input']>;
  lat?: InputMaybe<Scalars['Float']['input']>;
  link?: InputMaybe<Scalars['String']['input']>;
  lng?: InputMaybe<Scalars['Float']['input']>;
  location?: InputMaybe<Array<InputMaybe<ComponentNewLocationInput>>>;
  location_hint?: InputMaybe<Scalars['String']['input']>;
  lockedAt?: InputMaybe<Scalars['DateTime']['input']>;
  logo?: InputMaybe<Scalars['ID']['input']>;
  longDes?: InputMaybe<Scalars['String']['input']>;
  maagad?: InputMaybe<Scalars['ID']['input']>;
  mashaabims?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  matanots?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  matanots_offered?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  maxJoiners?: InputMaybe<Scalars['Int']['input']>;
  minJoiners?: InputMaybe<Scalars['Int']['input']>;
  missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  name?: InputMaybe<Scalars['String']['input']>;
  offer_email_lock?: InputMaybe<Scalars['String']['input']>;
  offer_expires_at?: InputMaybe<Scalars['DateTime']['input']>;
  offer_link_at?: InputMaybe<Scalars['DateTime']['input']>;
  offer_recipient_hint?: InputMaybe<Scalars['String']['input']>;
  offered_by?: InputMaybe<Scalars['ID']['input']>;
  offered_by_project?: InputMaybe<Scalars['ID']['input']>;
  open_mashaabims?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  open_missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  partialConsensusFallback?: InputMaybe<Enum_Ratson_Partialconsensusfallback>;
  pics?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pinecone_id?: InputMaybe<Scalars['String']['input']>;
  pricingTrack?: InputMaybe<Enum_Ratson_Pricingtrack>;
  process?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  radius?: InputMaybe<Scalars['Long']['input']>;
  ratson_match_jobs?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  ratson_proposals?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  ratson_shares?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  restime?: InputMaybe<Enum_Ratson_Restime>;
  share_status?: InputMaybe<Enum_Ratson_Share_Status>;
  sheiruts?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  startDate?: InputMaybe<Scalars['DateTime']['input']>;
  status_ratson?: InputMaybe<Enum_Ratson_Status_Ratson>;
  sub_category?: InputMaybe<Scalars['String']['input']>;
  terms_digest?: InputMaybe<Scalars['String']['input']>;
  totalbounti?: InputMaybe<Scalars['Float']['input']>;
  users_permissions_users?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  vallues?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  votes?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  willingnessModel?: InputMaybe<Enum_Ratson_Willingnessmodel>;
};

export type RatsonMatchJob = {
  __typename?: 'RatsonMatchJob';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  error?: Maybe<Scalars['String']['output']>;
  finished_at?: Maybe<Scalars['DateTime']['output']>;
  mode?: Maybe<Enum_Ratsonmatchjob_Mode>;
  proposals_created?: Maybe<Scalars['Int']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  ratson?: Maybe<RatsonEntityResponse>;
  started_at?: Maybe<Scalars['DateTime']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type RatsonMatchJobEntity = {
  __typename?: 'RatsonMatchJobEntity';
  attributes?: Maybe<RatsonMatchJob>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type RatsonMatchJobEntityResponse = {
  __typename?: 'RatsonMatchJobEntityResponse';
  data?: Maybe<RatsonMatchJobEntity>;
};

export type RatsonMatchJobEntityResponseCollection = {
  __typename?: 'RatsonMatchJobEntityResponseCollection';
  data: Array<RatsonMatchJobEntity>;
  meta: ResponseCollectionMeta;
};

export type RatsonMatchJobFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<RatsonMatchJobFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  error?: InputMaybe<StringFilterInput>;
  finished_at?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  mode?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<RatsonMatchJobFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<RatsonMatchJobFiltersInput>>>;
  proposals_created?: InputMaybe<IntFilterInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  ratson?: InputMaybe<RatsonFiltersInput>;
  started_at?: InputMaybe<DateTimeFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type RatsonMatchJobInput = {
  error?: InputMaybe<Scalars['String']['input']>;
  finished_at?: InputMaybe<Scalars['DateTime']['input']>;
  mode?: InputMaybe<Enum_Ratsonmatchjob_Mode>;
  proposals_created?: InputMaybe<Scalars['Int']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  ratson?: InputMaybe<Scalars['ID']['input']>;
  started_at?: InputMaybe<Scalars['DateTime']['input']>;
};

export type RatsonMatchJobRelationResponseCollection = {
  __typename?: 'RatsonMatchJobRelationResponseCollection';
  data: Array<RatsonMatchJobEntity>;
};

export type RatsonProposal = {
  __typename?: 'RatsonProposal';
  auto_generated?: Maybe<Scalars['Boolean']['output']>;
  covered_missions?: Maybe<Array<Maybe<ComponentNewCoveredMissions>>>;
  covered_resources?: Maybe<Array<Maybe<ComponentNewCoveredResources>>>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  entryCurrency?: Maybe<Scalars['String']['output']>;
  entryRate?: Maybe<Scalars['Float']['output']>;
  final_breakdown?: Maybe<Scalars['JSON']['output']>;
  forum?: Maybe<ForumEntityResponse>;
  hidden_by_wisher?: Maybe<Scalars['Boolean']['output']>;
  kind?: Maybe<Enum_Ratsonproposal_Kind>;
  matanot?: Maybe<MatanotEntityResponse>;
  matbea?: Maybe<MatbeaEntityResponse>;
  match_score?: Maybe<Scalars['Float']['output']>;
  negos?: Maybe<NegoRelationResponseCollection>;
  open_mashaabims?: Maybe<OpenMashaabimRelationResponseCollection>;
  open_mission?: Maybe<OpenMissionEntityResponse>;
  pricingTrack?: Maybe<Enum_Ratsonproposal_Pricingtrack>;
  project?: Maybe<ProjectEntityResponse>;
  proposer_users?: Maybe<UsersPermissionsUserRelationResponseCollection>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  ratson?: Maybe<RatsonEntityResponse>;
  ratson_willingness_entry?: Maybe<Array<Maybe<ComponentNewWillingnessEntries>>>;
  sheirutpends?: Maybe<SheirutpendRelationResponseCollection>;
  status_proposal?: Maybe<Enum_Ratsonproposal_Status_Proposal>;
  timegrama?: Maybe<TimegramaEntityResponse>;
  tosplits?: Maybe<TosplitRelationResponseCollection>;
  total_price?: Maybe<Scalars['Float']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  votes?: Maybe<VoteRelationResponseCollection>;
};


export type RatsonProposalCovered_MissionsArgs = {
  filters?: InputMaybe<ComponentNewCoveredMissionsFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RatsonProposalCovered_ResourcesArgs = {
  filters?: InputMaybe<ComponentNewCoveredResourcesFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RatsonProposalNegosArgs = {
  filters?: InputMaybe<NegoFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RatsonProposalOpen_MashaabimsArgs = {
  filters?: InputMaybe<OpenMashaabimFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RatsonProposalProposer_UsersArgs = {
  filters?: InputMaybe<UsersPermissionsUserFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RatsonProposalRatson_Willingness_EntryArgs = {
  filters?: InputMaybe<ComponentNewWillingnessEntriesFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RatsonProposalSheirutpendsArgs = {
  filters?: InputMaybe<SheirutpendFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RatsonProposalTosplitsArgs = {
  filters?: InputMaybe<TosplitFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RatsonProposalVotesArgs = {
  filters?: InputMaybe<VoteFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type RatsonProposalEntity = {
  __typename?: 'RatsonProposalEntity';
  attributes?: Maybe<RatsonProposal>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type RatsonProposalEntityResponse = {
  __typename?: 'RatsonProposalEntityResponse';
  data?: Maybe<RatsonProposalEntity>;
};

export type RatsonProposalEntityResponseCollection = {
  __typename?: 'RatsonProposalEntityResponseCollection';
  data: Array<RatsonProposalEntity>;
  meta: ResponseCollectionMeta;
};

export type RatsonProposalFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<RatsonProposalFiltersInput>>>;
  auto_generated?: InputMaybe<BooleanFilterInput>;
  covered_missions?: InputMaybe<ComponentNewCoveredMissionsFiltersInput>;
  covered_resources?: InputMaybe<ComponentNewCoveredResourcesFiltersInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  entryCurrency?: InputMaybe<StringFilterInput>;
  entryRate?: InputMaybe<FloatFilterInput>;
  final_breakdown?: InputMaybe<JsonFilterInput>;
  forum?: InputMaybe<ForumFiltersInput>;
  hidden_by_wisher?: InputMaybe<BooleanFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  kind?: InputMaybe<StringFilterInput>;
  matanot?: InputMaybe<MatanotFiltersInput>;
  matbea?: InputMaybe<MatbeaFiltersInput>;
  match_score?: InputMaybe<FloatFilterInput>;
  negos?: InputMaybe<NegoFiltersInput>;
  not?: InputMaybe<RatsonProposalFiltersInput>;
  open_mashaabims?: InputMaybe<OpenMashaabimFiltersInput>;
  open_mission?: InputMaybe<OpenMissionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<RatsonProposalFiltersInput>>>;
  pricingTrack?: InputMaybe<StringFilterInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  proposer_users?: InputMaybe<UsersPermissionsUserFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  ratson?: InputMaybe<RatsonFiltersInput>;
  ratson_willingness_entry?: InputMaybe<ComponentNewWillingnessEntriesFiltersInput>;
  sheirutpends?: InputMaybe<SheirutpendFiltersInput>;
  status_proposal?: InputMaybe<StringFilterInput>;
  timegrama?: InputMaybe<TimegramaFiltersInput>;
  tosplits?: InputMaybe<TosplitFiltersInput>;
  total_price?: InputMaybe<FloatFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  votes?: InputMaybe<VoteFiltersInput>;
};

export type RatsonProposalInput = {
  auto_generated?: InputMaybe<Scalars['Boolean']['input']>;
  covered_missions?: InputMaybe<Array<InputMaybe<ComponentNewCoveredMissionsInput>>>;
  covered_resources?: InputMaybe<Array<InputMaybe<ComponentNewCoveredResourcesInput>>>;
  entryCurrency?: InputMaybe<Scalars['String']['input']>;
  entryRate?: InputMaybe<Scalars['Float']['input']>;
  final_breakdown?: InputMaybe<Scalars['JSON']['input']>;
  forum?: InputMaybe<Scalars['ID']['input']>;
  hidden_by_wisher?: InputMaybe<Scalars['Boolean']['input']>;
  kind?: InputMaybe<Enum_Ratsonproposal_Kind>;
  matanot?: InputMaybe<Scalars['ID']['input']>;
  matbea?: InputMaybe<Scalars['ID']['input']>;
  match_score?: InputMaybe<Scalars['Float']['input']>;
  negos?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  open_mashaabims?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  open_mission?: InputMaybe<Scalars['ID']['input']>;
  pricingTrack?: InputMaybe<Enum_Ratsonproposal_Pricingtrack>;
  project?: InputMaybe<Scalars['ID']['input']>;
  proposer_users?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  ratson?: InputMaybe<Scalars['ID']['input']>;
  ratson_willingness_entry?: InputMaybe<Array<InputMaybe<ComponentNewWillingnessEntriesInput>>>;
  sheirutpends?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  status_proposal?: InputMaybe<Enum_Ratsonproposal_Status_Proposal>;
  timegrama?: InputMaybe<Scalars['ID']['input']>;
  tosplits?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  total_price?: InputMaybe<Scalars['Float']['input']>;
  votes?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type RatsonProposalRelationResponseCollection = {
  __typename?: 'RatsonProposalRelationResponseCollection';
  data: Array<RatsonProposalEntity>;
};

export type RatsonRelationResponseCollection = {
  __typename?: 'RatsonRelationResponseCollection';
  data: Array<RatsonEntity>;
};

export type RatsonShare = {
  __typename?: 'RatsonShare';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  halukas?: Maybe<HalukaRelationResponseCollection>;
  joinedAt?: Maybe<Scalars['DateTime']['output']>;
  leftAt?: Maybe<Scalars['DateTime']['output']>;
  matbea?: Maybe<MatbeaEntityResponse>;
  maxContribution?: Maybe<Scalars['Float']['output']>;
  notificationsOn?: Maybe<Scalars['Boolean']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  ratson?: Maybe<RatsonEntityResponse>;
  role?: Maybe<Enum_Ratsonshare_Role>;
  signedVersion?: Maybe<Scalars['String']['output']>;
  status_share?: Maybe<Enum_Ratsonshare_Status_Share>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
};


export type RatsonShareHalukasArgs = {
  filters?: InputMaybe<HalukaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type RatsonShareEntity = {
  __typename?: 'RatsonShareEntity';
  attributes?: Maybe<RatsonShare>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type RatsonShareEntityResponse = {
  __typename?: 'RatsonShareEntityResponse';
  data?: Maybe<RatsonShareEntity>;
};

export type RatsonShareEntityResponseCollection = {
  __typename?: 'RatsonShareEntityResponseCollection';
  data: Array<RatsonShareEntity>;
  meta: ResponseCollectionMeta;
};

export type RatsonShareFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<RatsonShareFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  halukas?: InputMaybe<HalukaFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  joinedAt?: InputMaybe<DateTimeFilterInput>;
  leftAt?: InputMaybe<DateTimeFilterInput>;
  matbea?: InputMaybe<MatbeaFiltersInput>;
  maxContribution?: InputMaybe<FloatFilterInput>;
  not?: InputMaybe<RatsonShareFiltersInput>;
  notificationsOn?: InputMaybe<BooleanFilterInput>;
  or?: InputMaybe<Array<InputMaybe<RatsonShareFiltersInput>>>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  ratson?: InputMaybe<RatsonFiltersInput>;
  role?: InputMaybe<StringFilterInput>;
  signedVersion?: InputMaybe<StringFilterInput>;
  status_share?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type RatsonShareInput = {
  halukas?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  joinedAt?: InputMaybe<Scalars['DateTime']['input']>;
  leftAt?: InputMaybe<Scalars['DateTime']['input']>;
  matbea?: InputMaybe<Scalars['ID']['input']>;
  maxContribution?: InputMaybe<Scalars['Float']['input']>;
  notificationsOn?: InputMaybe<Scalars['Boolean']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  ratson?: InputMaybe<Scalars['ID']['input']>;
  role?: InputMaybe<Enum_Ratsonshare_Role>;
  signedVersion?: InputMaybe<Scalars['String']['input']>;
  status_share?: InputMaybe<Enum_Ratsonshare_Status_Share>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
};

export type RatsonShareRelationResponseCollection = {
  __typename?: 'RatsonShareRelationResponseCollection';
  data: Array<RatsonShareEntity>;
};

export type ResourceBooking = {
  __typename?: 'ResourceBooking';
  cancelReason?: Maybe<Enum_Resourcebooking_Cancelreason>;
  consumer_user?: Maybe<UsersPermissionsUserEntityResponse>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  end?: Maybe<Scalars['DateTime']['output']>;
  holdExpiresAt?: Maybe<Scalars['DateTime']['output']>;
  maap?: Maybe<MaapEntityResponse>;
  mashaabim?: Maybe<MashaabimEntityResponse>;
  mashabetahalich?: Maybe<MashabetahalichEntityResponse>;
  note?: Maybe<Scalars['String']['output']>;
  open_mashaabim?: Maybe<OpenMashaabimEntityResponse>;
  owner?: Maybe<UsersPermissionsUserEntityResponse>;
  project?: Maybe<ProjectEntityResponse>;
  quantity?: Maybe<Scalars['Float']['output']>;
  rikmash?: Maybe<RikmashEntityResponse>;
  sheirut?: Maybe<SheirutEntityResponse>;
  source?: Maybe<Enum_Resourcebooking_Source>;
  sp?: Maybe<SpEntityResponse>;
  start: Scalars['DateTime']['output'];
  status?: Maybe<Enum_Resourcebooking_Status>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type ResourceBookingEntity = {
  __typename?: 'ResourceBookingEntity';
  attributes?: Maybe<ResourceBooking>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type ResourceBookingEntityResponse = {
  __typename?: 'ResourceBookingEntityResponse';
  data?: Maybe<ResourceBookingEntity>;
};

export type ResourceBookingEntityResponseCollection = {
  __typename?: 'ResourceBookingEntityResponseCollection';
  data: Array<ResourceBookingEntity>;
  meta: ResponseCollectionMeta;
};

export type ResourceBookingFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ResourceBookingFiltersInput>>>;
  cancelReason?: InputMaybe<StringFilterInput>;
  consumer_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  end?: InputMaybe<DateTimeFilterInput>;
  holdExpiresAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  maap?: InputMaybe<MaapFiltersInput>;
  mashaabim?: InputMaybe<MashaabimFiltersInput>;
  mashabetahalich?: InputMaybe<MashabetahalichFiltersInput>;
  not?: InputMaybe<ResourceBookingFiltersInput>;
  note?: InputMaybe<StringFilterInput>;
  open_mashaabim?: InputMaybe<OpenMashaabimFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ResourceBookingFiltersInput>>>;
  owner?: InputMaybe<UsersPermissionsUserFiltersInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  quantity?: InputMaybe<FloatFilterInput>;
  rikmash?: InputMaybe<RikmashFiltersInput>;
  sheirut?: InputMaybe<SheirutFiltersInput>;
  source?: InputMaybe<StringFilterInput>;
  sp?: InputMaybe<SpFiltersInput>;
  start?: InputMaybe<DateTimeFilterInput>;
  status?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type ResourceBookingInput = {
  cancelReason?: InputMaybe<Enum_Resourcebooking_Cancelreason>;
  consumer_user?: InputMaybe<Scalars['ID']['input']>;
  end?: InputMaybe<Scalars['DateTime']['input']>;
  holdExpiresAt?: InputMaybe<Scalars['DateTime']['input']>;
  maap?: InputMaybe<Scalars['ID']['input']>;
  mashaabim?: InputMaybe<Scalars['ID']['input']>;
  mashabetahalich?: InputMaybe<Scalars['ID']['input']>;
  note?: InputMaybe<Scalars['String']['input']>;
  open_mashaabim?: InputMaybe<Scalars['ID']['input']>;
  owner?: InputMaybe<Scalars['ID']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  quantity?: InputMaybe<Scalars['Float']['input']>;
  rikmash?: InputMaybe<Scalars['ID']['input']>;
  sheirut?: InputMaybe<Scalars['ID']['input']>;
  source?: InputMaybe<Enum_Resourcebooking_Source>;
  sp?: InputMaybe<Scalars['ID']['input']>;
  start?: InputMaybe<Scalars['DateTime']['input']>;
  status?: InputMaybe<Enum_Resourcebooking_Status>;
};

export type ResourceBookingRelationResponseCollection = {
  __typename?: 'ResourceBookingRelationResponseCollection';
  data: Array<ResourceBookingEntity>;
};

export type ResponseCollectionMeta = {
  __typename?: 'ResponseCollectionMeta';
  pagination: Pagination;
};

export type Richtext = {
  __typename?: 'Richtext';
  bg?: Maybe<Scalars['String']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  desc?: Maybe<Scalars['JSON']['output']>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<RichtextRelationResponseCollection>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};


export type RichtextLocalizationsArgs = {
  filters?: InputMaybe<RichtextFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type RichtextEntity = {
  __typename?: 'RichtextEntity';
  attributes?: Maybe<Richtext>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type RichtextEntityResponse = {
  __typename?: 'RichtextEntityResponse';
  data?: Maybe<RichtextEntity>;
};

export type RichtextEntityResponseCollection = {
  __typename?: 'RichtextEntityResponseCollection';
  data: Array<RichtextEntity>;
  meta: ResponseCollectionMeta;
};

export type RichtextFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<RichtextFiltersInput>>>;
  bg?: InputMaybe<StringFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  desc?: InputMaybe<JsonFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<RichtextFiltersInput>;
  not?: InputMaybe<RichtextFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<RichtextFiltersInput>>>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type RichtextInput = {
  bg?: InputMaybe<Scalars['String']['input']>;
  desc?: InputMaybe<Scalars['JSON']['input']>;
};

export type RichtextRelationResponseCollection = {
  __typename?: 'RichtextRelationResponseCollection';
  data: Array<RichtextEntity>;
};

export type RikmaEvent = {
  __typename?: 'RikmaEvent';
  afterUrl?: Maybe<Scalars['String']['output']>;
  agenda?: Maybe<Array<Maybe<ComponentEventsAgendaItem>>>;
  audience?: Maybe<Scalars['String']['output']>;
  consentText?: Maybe<Scalars['String']['output']>;
  cover?: Maybe<UploadFileEntityResponse>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  createdByUser?: Maybe<UsersPermissionsUserEntityResponse>;
  decision?: Maybe<DecisionEntityResponse>;
  description?: Maybe<Scalars['String']['output']>;
  faq?: Maybe<Array<Maybe<ComponentEventsFaqItem>>>;
  form?: Maybe<Scalars['JSON']['output']>;
  hosts?: Maybe<UsersPermissionsUserRelationResponseCollection>;
  kind?: Maybe<Enum_Rikmaevent_Kind>;
  lang?: Maybe<Scalars['String']['output']>;
  lifecycle?: Maybe<Enum_Rikmaevent_Lifecycle>;
  outcomes?: Maybe<Scalars['String']['output']>;
  project: ProjectEntityResponse;
  publishedOn?: Maybe<Scalars['DateTime']['output']>;
  registrations?: Maybe<EventRegistrationRelationResponseCollection>;
  sessions?: Maybe<Array<Maybe<ComponentEventsSession>>>;
  slug: Scalars['String']['output'];
  status?: Maybe<Enum_Rikmaevent_Status>;
  tagline?: Maybe<Scalars['String']['output']>;
  title: Scalars['String']['output'];
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};


export type RikmaEventAgendaArgs = {
  filters?: InputMaybe<ComponentEventsAgendaItemFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RikmaEventFaqArgs = {
  filters?: InputMaybe<ComponentEventsFaqItemFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RikmaEventHostsArgs = {
  filters?: InputMaybe<UsersPermissionsUserFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RikmaEventRegistrationsArgs = {
  filters?: InputMaybe<EventRegistrationFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RikmaEventSessionsArgs = {
  filters?: InputMaybe<ComponentEventsSessionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type RikmaEventEntity = {
  __typename?: 'RikmaEventEntity';
  attributes?: Maybe<RikmaEvent>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type RikmaEventEntityResponse = {
  __typename?: 'RikmaEventEntityResponse';
  data?: Maybe<RikmaEventEntity>;
};

export type RikmaEventEntityResponseCollection = {
  __typename?: 'RikmaEventEntityResponseCollection';
  data: Array<RikmaEventEntity>;
  meta: ResponseCollectionMeta;
};

export type RikmaEventFiltersInput = {
  afterUrl?: InputMaybe<StringFilterInput>;
  agenda?: InputMaybe<ComponentEventsAgendaItemFiltersInput>;
  and?: InputMaybe<Array<InputMaybe<RikmaEventFiltersInput>>>;
  audience?: InputMaybe<StringFilterInput>;
  consentText?: InputMaybe<StringFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  createdByUser?: InputMaybe<UsersPermissionsUserFiltersInput>;
  decision?: InputMaybe<DecisionFiltersInput>;
  description?: InputMaybe<StringFilterInput>;
  faq?: InputMaybe<ComponentEventsFaqItemFiltersInput>;
  form?: InputMaybe<JsonFilterInput>;
  hosts?: InputMaybe<UsersPermissionsUserFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  kind?: InputMaybe<StringFilterInput>;
  lang?: InputMaybe<StringFilterInput>;
  lifecycle?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<RikmaEventFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<RikmaEventFiltersInput>>>;
  outcomes?: InputMaybe<StringFilterInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  publishedOn?: InputMaybe<DateTimeFilterInput>;
  registrations?: InputMaybe<EventRegistrationFiltersInput>;
  sessions?: InputMaybe<ComponentEventsSessionFiltersInput>;
  slug?: InputMaybe<StringFilterInput>;
  status?: InputMaybe<StringFilterInput>;
  tagline?: InputMaybe<StringFilterInput>;
  title?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type RikmaEventInput = {
  afterUrl?: InputMaybe<Scalars['String']['input']>;
  agenda?: InputMaybe<Array<InputMaybe<ComponentEventsAgendaItemInput>>>;
  audience?: InputMaybe<Scalars['String']['input']>;
  consentText?: InputMaybe<Scalars['String']['input']>;
  cover?: InputMaybe<Scalars['ID']['input']>;
  createdByUser?: InputMaybe<Scalars['ID']['input']>;
  decision?: InputMaybe<Scalars['ID']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  faq?: InputMaybe<Array<InputMaybe<ComponentEventsFaqItemInput>>>;
  form?: InputMaybe<Scalars['JSON']['input']>;
  hosts?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  kind?: InputMaybe<Enum_Rikmaevent_Kind>;
  lang?: InputMaybe<Scalars['String']['input']>;
  lifecycle?: InputMaybe<Enum_Rikmaevent_Lifecycle>;
  outcomes?: InputMaybe<Scalars['String']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  publishedOn?: InputMaybe<Scalars['DateTime']['input']>;
  registrations?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sessions?: InputMaybe<Array<InputMaybe<ComponentEventsSessionInput>>>;
  slug?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<Enum_Rikmaevent_Status>;
  tagline?: InputMaybe<Scalars['String']['input']>;
  title?: InputMaybe<Scalars['String']['input']>;
};

export type RikmaEventRelationResponseCollection = {
  __typename?: 'RikmaEventRelationResponseCollection';
  data: Array<RikmaEventEntity>;
};

export type RikmaStake = {
  __typename?: 'RikmaStake';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  decision?: Maybe<DecisionEntityResponse>;
  endedAt?: Maybe<Scalars['DateTime']['output']>;
  host?: Maybe<ProjectEntityResponse>;
  partner?: Maybe<ProjectEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  startedAt?: Maybe<Scalars['DateTime']['output']>;
  status?: Maybe<Enum_Rikmastake_Status>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type RikmaStakeEntity = {
  __typename?: 'RikmaStakeEntity';
  attributes?: Maybe<RikmaStake>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type RikmaStakeEntityResponse = {
  __typename?: 'RikmaStakeEntityResponse';
  data?: Maybe<RikmaStakeEntity>;
};

export type RikmaStakeEntityResponseCollection = {
  __typename?: 'RikmaStakeEntityResponseCollection';
  data: Array<RikmaStakeEntity>;
  meta: ResponseCollectionMeta;
};

export type RikmaStakeFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<RikmaStakeFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  decision?: InputMaybe<DecisionFiltersInput>;
  endedAt?: InputMaybe<DateTimeFilterInput>;
  host?: InputMaybe<ProjectFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  not?: InputMaybe<RikmaStakeFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<RikmaStakeFiltersInput>>>;
  partner?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  startedAt?: InputMaybe<DateTimeFilterInput>;
  status?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type RikmaStakeInput = {
  decision?: InputMaybe<Scalars['ID']['input']>;
  endedAt?: InputMaybe<Scalars['DateTime']['input']>;
  host?: InputMaybe<Scalars['ID']['input']>;
  partner?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  startedAt?: InputMaybe<Scalars['DateTime']['input']>;
  status?: InputMaybe<Enum_Rikmastake_Status>;
};

export type RikmaStakeRelationResponseCollection = {
  __typename?: 'RikmaStakeRelationResponseCollection';
  data: Array<RikmaStakeEntity>;
};

export type Rikmash = {
  __typename?: 'Rikmash';
  agprice?: Maybe<Scalars['Float']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  cyclesCount?: Maybe<Scalars['Int']['output']>;
  deliveries?: Maybe<Array<Maybe<ComponentProjectsDeliveries>>>;
  firstDeliveryAt?: Maybe<Scalars['DateTime']['output']>;
  haamadas?: Maybe<HaamadaRelationResponseCollection>;
  hm?: Maybe<Scalars['Float']['output']>;
  isMust?: Maybe<Scalars['Boolean']['output']>;
  isYesod?: Maybe<Scalars['Boolean']['output']>;
  kindOf?: Maybe<Enum_Rikmash_Kindof>;
  lastDeliveryAt?: Maybe<Scalars['DateTime']['output']>;
  maaps?: Maybe<MaapRelationResponseCollection>;
  mashabetahalich?: Maybe<MashabetahalichEntityResponse>;
  name?: Maybe<Scalars['String']['output']>;
  open_mashaabim?: Maybe<OpenMashaabimEntityResponse>;
  owner_project?: Maybe<ProjectEntityResponse>;
  price?: Maybe<Scalars['Float']['output']>;
  project?: Maybe<ProjectEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  quantityDelivered?: Maybe<Scalars['Float']['output']>;
  sp?: Maybe<SpEntityResponse>;
  spnot?: Maybe<Scalars['String']['output']>;
  sqadualed?: Maybe<Scalars['DateTime']['output']>;
  sqadualef?: Maybe<Scalars['DateTime']['output']>;
  summary?: Maybe<Scalars['String']['output']>;
  total?: Maybe<Scalars['Float']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
};


export type RikmashDeliveriesArgs = {
  filters?: InputMaybe<ComponentProjectsDeliveriesFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RikmashHaamadasArgs = {
  filters?: InputMaybe<HaamadaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RikmashMaapsArgs = {
  filters?: InputMaybe<MaapFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type RikmashEntity = {
  __typename?: 'RikmashEntity';
  attributes?: Maybe<Rikmash>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type RikmashEntityResponse = {
  __typename?: 'RikmashEntityResponse';
  data?: Maybe<RikmashEntity>;
};

export type RikmashEntityResponseCollection = {
  __typename?: 'RikmashEntityResponseCollection';
  data: Array<RikmashEntity>;
  meta: ResponseCollectionMeta;
};

export type RikmashFiltersInput = {
  agprice?: InputMaybe<FloatFilterInput>;
  and?: InputMaybe<Array<InputMaybe<RikmashFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  cyclesCount?: InputMaybe<IntFilterInput>;
  deliveries?: InputMaybe<ComponentProjectsDeliveriesFiltersInput>;
  firstDeliveryAt?: InputMaybe<DateTimeFilterInput>;
  haamadas?: InputMaybe<HaamadaFiltersInput>;
  hm?: InputMaybe<FloatFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  isMust?: InputMaybe<BooleanFilterInput>;
  isYesod?: InputMaybe<BooleanFilterInput>;
  kindOf?: InputMaybe<StringFilterInput>;
  lastDeliveryAt?: InputMaybe<DateTimeFilterInput>;
  maaps?: InputMaybe<MaapFiltersInput>;
  mashabetahalich?: InputMaybe<MashabetahalichFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<RikmashFiltersInput>;
  open_mashaabim?: InputMaybe<OpenMashaabimFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<RikmashFiltersInput>>>;
  owner_project?: InputMaybe<ProjectFiltersInput>;
  price?: InputMaybe<FloatFilterInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  quantityDelivered?: InputMaybe<FloatFilterInput>;
  sp?: InputMaybe<SpFiltersInput>;
  spnot?: InputMaybe<StringFilterInput>;
  sqadualed?: InputMaybe<DateTimeFilterInput>;
  sqadualef?: InputMaybe<DateTimeFilterInput>;
  summary?: InputMaybe<StringFilterInput>;
  total?: InputMaybe<FloatFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type RikmashInput = {
  agprice?: InputMaybe<Scalars['Float']['input']>;
  cyclesCount?: InputMaybe<Scalars['Int']['input']>;
  deliveries?: InputMaybe<Array<InputMaybe<ComponentProjectsDeliveriesInput>>>;
  firstDeliveryAt?: InputMaybe<Scalars['DateTime']['input']>;
  haamadas?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  hm?: InputMaybe<Scalars['Float']['input']>;
  isMust?: InputMaybe<Scalars['Boolean']['input']>;
  isYesod?: InputMaybe<Scalars['Boolean']['input']>;
  kindOf?: InputMaybe<Enum_Rikmash_Kindof>;
  lastDeliveryAt?: InputMaybe<Scalars['DateTime']['input']>;
  maaps?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  mashabetahalich?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  open_mashaabim?: InputMaybe<Scalars['ID']['input']>;
  owner_project?: InputMaybe<Scalars['ID']['input']>;
  price?: InputMaybe<Scalars['Float']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  quantityDelivered?: InputMaybe<Scalars['Float']['input']>;
  sp?: InputMaybe<Scalars['ID']['input']>;
  spnot?: InputMaybe<Scalars['String']['input']>;
  sqadualed?: InputMaybe<Scalars['DateTime']['input']>;
  sqadualef?: InputMaybe<Scalars['DateTime']['input']>;
  summary?: InputMaybe<Scalars['String']['input']>;
  total?: InputMaybe<Scalars['Float']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
};

export type RikmashRelationResponseCollection = {
  __typename?: 'RikmashRelationResponseCollection';
  data: Array<RikmashEntity>;
};

export type RosterPeriod = {
  __typename?: 'RosterPeriod';
  assignments?: Maybe<ShiftAssignmentRelationResponseCollection>;
  closedAt?: Maybe<Scalars['DateTime']['output']>;
  closesAt: Scalars['DateTime']['output'];
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  draftedAt?: Maybe<Scalars['DateTime']['output']>;
  end: Scalars['DateTime']['output'];
  holes?: Maybe<Scalars['Int']['output']>;
  periodKey?: Maybe<Scalars['String']['output']>;
  project?: Maybe<ProjectEntityResponse>;
  quotaSnapshot?: Maybe<Scalars['JSON']['output']>;
  seed?: Maybe<Scalars['String']['output']>;
  shift_plan?: Maybe<ShiftPlanEntityResponse>;
  shifts?: Maybe<ShiftRelationResponseCollection>;
  start: Scalars['DateTime']['output'];
  state?: Maybe<Enum_Rosterperiod_State>;
  timegrama?: Maybe<TimegramaEntityResponse>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};


export type RosterPeriodAssignmentsArgs = {
  filters?: InputMaybe<ShiftAssignmentFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type RosterPeriodShiftsArgs = {
  filters?: InputMaybe<ShiftFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type RosterPeriodEntity = {
  __typename?: 'RosterPeriodEntity';
  attributes?: Maybe<RosterPeriod>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type RosterPeriodEntityResponse = {
  __typename?: 'RosterPeriodEntityResponse';
  data?: Maybe<RosterPeriodEntity>;
};

export type RosterPeriodEntityResponseCollection = {
  __typename?: 'RosterPeriodEntityResponseCollection';
  data: Array<RosterPeriodEntity>;
  meta: ResponseCollectionMeta;
};

export type RosterPeriodFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<RosterPeriodFiltersInput>>>;
  assignments?: InputMaybe<ShiftAssignmentFiltersInput>;
  closedAt?: InputMaybe<DateTimeFilterInput>;
  closesAt?: InputMaybe<DateTimeFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  draftedAt?: InputMaybe<DateTimeFilterInput>;
  end?: InputMaybe<DateTimeFilterInput>;
  holes?: InputMaybe<IntFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  not?: InputMaybe<RosterPeriodFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<RosterPeriodFiltersInput>>>;
  periodKey?: InputMaybe<StringFilterInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  quotaSnapshot?: InputMaybe<JsonFilterInput>;
  seed?: InputMaybe<StringFilterInput>;
  shift_plan?: InputMaybe<ShiftPlanFiltersInput>;
  shifts?: InputMaybe<ShiftFiltersInput>;
  start?: InputMaybe<DateTimeFilterInput>;
  state?: InputMaybe<StringFilterInput>;
  timegrama?: InputMaybe<TimegramaFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type RosterPeriodInput = {
  assignments?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  closedAt?: InputMaybe<Scalars['DateTime']['input']>;
  closesAt?: InputMaybe<Scalars['DateTime']['input']>;
  draftedAt?: InputMaybe<Scalars['DateTime']['input']>;
  end?: InputMaybe<Scalars['DateTime']['input']>;
  holes?: InputMaybe<Scalars['Int']['input']>;
  periodKey?: InputMaybe<Scalars['String']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  quotaSnapshot?: InputMaybe<Scalars['JSON']['input']>;
  seed?: InputMaybe<Scalars['String']['input']>;
  shift_plan?: InputMaybe<Scalars['ID']['input']>;
  shifts?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  start?: InputMaybe<Scalars['DateTime']['input']>;
  state?: InputMaybe<Enum_Rosterperiod_State>;
  timegrama?: InputMaybe<Scalars['ID']['input']>;
};

export type RosterPeriodRelationResponseCollection = {
  __typename?: 'RosterPeriodRelationResponseCollection';
  data: Array<RosterPeriodEntity>;
};

export type Sale = {
  __typename?: 'Sale';
  confirmedBy?: Maybe<Enum_Sale_Confirmedby>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  customer?: Maybe<UsersPermissionsUserEntityResponse>;
  customerAmount?: Maybe<Scalars['Float']['output']>;
  customerRef?: Maybe<Scalars['String']['output']>;
  customerReportedAt?: Maybe<Scalars['DateTime']['output']>;
  cycleEnd?: Maybe<Scalars['DateTime']['output']>;
  cycleStart?: Maybe<Scalars['DateTime']['output']>;
  date?: Maybe<Scalars['DateTime']['output']>;
  decision?: Maybe<DecisionEntityResponse>;
  entryCurrency?: Maybe<Scalars['String']['output']>;
  entryRate?: Maybe<Scalars['Float']['output']>;
  externalId?: Maybe<Scalars['String']['output']>;
  finishDate?: Maybe<Scalars['DateTime']['output']>;
  holderDecidedAt?: Maybe<Scalars['DateTime']['output']>;
  holderStatus?: Maybe<Enum_Sale_Holderstatus>;
  in?: Maybe<Scalars['Float']['output']>;
  isDonation?: Maybe<Scalars['Boolean']['output']>;
  isMonterActive?: Maybe<Scalars['Boolean']['output']>;
  isSiteShareIncome?: Maybe<Scalars['Boolean']['output']>;
  isStakeIncome?: Maybe<Scalars['Boolean']['output']>;
  listPrice?: Maybe<Scalars['Float']['output']>;
  matanot?: Maybe<MatanotEntityResponse>;
  monters?: Maybe<MonterRelationResponseCollection>;
  note?: Maybe<Scalars['String']['output']>;
  order?: Maybe<OrderEntityResponse>;
  pending?: Maybe<Scalars['Boolean']['output']>;
  product_variant?: Maybe<ProductVariantEntityResponse>;
  project?: Maybe<ProjectEntityResponse>;
  promotion?: Maybe<PromotionEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  receivedConfirmedAt?: Maybe<Scalars['DateTime']['output']>;
  recurring?: Maybe<Scalars['Boolean']['output']>;
  recurringSales?: Maybe<SaleRelationResponseCollection>;
  recurringSource?: Maybe<SaleEntityResponse>;
  reporter?: Maybe<UsersPermissionsUserEntityResponse>;
  sheiruts?: Maybe<SheirutRelationResponseCollection>;
  source?: Maybe<Enum_Sale_Source>;
  source_project?: Maybe<ProjectEntityResponse>;
  splited: Scalars['Boolean']['output'];
  startDate?: Maybe<Scalars['DateTime']['output']>;
  tosplits?: Maybe<TosplitRelationResponseCollection>;
  unit?: Maybe<Scalars['Float']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
};


export type SaleMontersArgs = {
  filters?: InputMaybe<MonterFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SaleRecurringSalesArgs = {
  filters?: InputMaybe<SaleFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SaleSheirutsArgs = {
  filters?: InputMaybe<SheirutFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SaleTosplitsArgs = {
  filters?: InputMaybe<TosplitFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type SaleEntity = {
  __typename?: 'SaleEntity';
  attributes?: Maybe<Sale>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type SaleEntityResponse = {
  __typename?: 'SaleEntityResponse';
  data?: Maybe<SaleEntity>;
};

export type SaleEntityResponseCollection = {
  __typename?: 'SaleEntityResponseCollection';
  data: Array<SaleEntity>;
  meta: ResponseCollectionMeta;
};

export type SaleFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<SaleFiltersInput>>>;
  confirmedBy?: InputMaybe<StringFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  customer?: InputMaybe<UsersPermissionsUserFiltersInput>;
  customerAmount?: InputMaybe<FloatFilterInput>;
  customerRef?: InputMaybe<StringFilterInput>;
  customerReportedAt?: InputMaybe<DateTimeFilterInput>;
  cycleEnd?: InputMaybe<DateTimeFilterInput>;
  cycleStart?: InputMaybe<DateTimeFilterInput>;
  date?: InputMaybe<DateTimeFilterInput>;
  decision?: InputMaybe<DecisionFiltersInput>;
  entryCurrency?: InputMaybe<StringFilterInput>;
  entryRate?: InputMaybe<FloatFilterInput>;
  externalId?: InputMaybe<StringFilterInput>;
  finishDate?: InputMaybe<DateTimeFilterInput>;
  holderDecidedAt?: InputMaybe<DateTimeFilterInput>;
  holderStatus?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  in?: InputMaybe<FloatFilterInput>;
  isDonation?: InputMaybe<BooleanFilterInput>;
  isMonterActive?: InputMaybe<BooleanFilterInput>;
  isSiteShareIncome?: InputMaybe<BooleanFilterInput>;
  isStakeIncome?: InputMaybe<BooleanFilterInput>;
  listPrice?: InputMaybe<FloatFilterInput>;
  matanot?: InputMaybe<MatanotFiltersInput>;
  monters?: InputMaybe<MonterFiltersInput>;
  not?: InputMaybe<SaleFiltersInput>;
  note?: InputMaybe<StringFilterInput>;
  or?: InputMaybe<Array<InputMaybe<SaleFiltersInput>>>;
  order?: InputMaybe<OrderFiltersInput>;
  pending?: InputMaybe<BooleanFilterInput>;
  product_variant?: InputMaybe<ProductVariantFiltersInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  promotion?: InputMaybe<PromotionFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  receivedConfirmedAt?: InputMaybe<DateTimeFilterInput>;
  recurring?: InputMaybe<BooleanFilterInput>;
  recurringSales?: InputMaybe<SaleFiltersInput>;
  recurringSource?: InputMaybe<SaleFiltersInput>;
  reporter?: InputMaybe<UsersPermissionsUserFiltersInput>;
  sheiruts?: InputMaybe<SheirutFiltersInput>;
  source?: InputMaybe<StringFilterInput>;
  source_project?: InputMaybe<ProjectFiltersInput>;
  splited?: InputMaybe<BooleanFilterInput>;
  startDate?: InputMaybe<DateTimeFilterInput>;
  tosplits?: InputMaybe<TosplitFiltersInput>;
  unit?: InputMaybe<FloatFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type SaleInput = {
  confirmedBy?: InputMaybe<Enum_Sale_Confirmedby>;
  customer?: InputMaybe<Scalars['ID']['input']>;
  customerAmount?: InputMaybe<Scalars['Float']['input']>;
  customerRef?: InputMaybe<Scalars['String']['input']>;
  customerReportedAt?: InputMaybe<Scalars['DateTime']['input']>;
  cycleEnd?: InputMaybe<Scalars['DateTime']['input']>;
  cycleStart?: InputMaybe<Scalars['DateTime']['input']>;
  date?: InputMaybe<Scalars['DateTime']['input']>;
  decision?: InputMaybe<Scalars['ID']['input']>;
  entryCurrency?: InputMaybe<Scalars['String']['input']>;
  entryRate?: InputMaybe<Scalars['Float']['input']>;
  externalId?: InputMaybe<Scalars['String']['input']>;
  finishDate?: InputMaybe<Scalars['DateTime']['input']>;
  holderDecidedAt?: InputMaybe<Scalars['DateTime']['input']>;
  holderStatus?: InputMaybe<Enum_Sale_Holderstatus>;
  in?: InputMaybe<Scalars['Float']['input']>;
  isDonation?: InputMaybe<Scalars['Boolean']['input']>;
  isMonterActive?: InputMaybe<Scalars['Boolean']['input']>;
  isSiteShareIncome?: InputMaybe<Scalars['Boolean']['input']>;
  isStakeIncome?: InputMaybe<Scalars['Boolean']['input']>;
  listPrice?: InputMaybe<Scalars['Float']['input']>;
  matanot?: InputMaybe<Scalars['ID']['input']>;
  monters?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  note?: InputMaybe<Scalars['String']['input']>;
  order?: InputMaybe<Scalars['ID']['input']>;
  pending?: InputMaybe<Scalars['Boolean']['input']>;
  product_variant?: InputMaybe<Scalars['ID']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  promotion?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  receivedConfirmedAt?: InputMaybe<Scalars['DateTime']['input']>;
  recurring?: InputMaybe<Scalars['Boolean']['input']>;
  recurringSales?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  recurringSource?: InputMaybe<Scalars['ID']['input']>;
  reporter?: InputMaybe<Scalars['ID']['input']>;
  sheiruts?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  source?: InputMaybe<Enum_Sale_Source>;
  source_project?: InputMaybe<Scalars['ID']['input']>;
  splited?: InputMaybe<Scalars['Boolean']['input']>;
  startDate?: InputMaybe<Scalars['DateTime']['input']>;
  tosplits?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  unit?: InputMaybe<Scalars['Float']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
};

export type SaleRelationResponseCollection = {
  __typename?: 'SaleRelationResponseCollection';
  data: Array<SaleEntity>;
};

export type SealedEnvelope = {
  __typename?: 'SealedEnvelope';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  envelopeId: Scalars['String']['output'];
  payload: Scalars['JSON']['output'];
  spaceId: Scalars['String']['output'];
  ts?: Maybe<Scalars['Long']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type SealedEnvelopeEntity = {
  __typename?: 'SealedEnvelopeEntity';
  attributes?: Maybe<SealedEnvelope>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type SealedEnvelopeEntityResponse = {
  __typename?: 'SealedEnvelopeEntityResponse';
  data?: Maybe<SealedEnvelopeEntity>;
};

export type SealedEnvelopeEntityResponseCollection = {
  __typename?: 'SealedEnvelopeEntityResponseCollection';
  data: Array<SealedEnvelopeEntity>;
  meta: ResponseCollectionMeta;
};

export type SealedEnvelopeFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<SealedEnvelopeFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  envelopeId?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  not?: InputMaybe<SealedEnvelopeFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<SealedEnvelopeFiltersInput>>>;
  payload?: InputMaybe<JsonFilterInput>;
  spaceId?: InputMaybe<StringFilterInput>;
  ts?: InputMaybe<LongFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type SealedEnvelopeInput = {
  envelopeId?: InputMaybe<Scalars['String']['input']>;
  payload?: InputMaybe<Scalars['JSON']['input']>;
  spaceId?: InputMaybe<Scalars['String']['input']>;
  ts?: InputMaybe<Scalars['Long']['input']>;
};

export type Seeder = {
  __typename?: 'Seeder';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  finnish?: Maybe<Scalars['DateTime']['output']>;
  mesimabetahalich?: Maybe<MesimabetahalichEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  start?: Maybe<Scalars['DateTime']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type SeederEntity = {
  __typename?: 'SeederEntity';
  attributes?: Maybe<Seeder>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type SeederEntityResponse = {
  __typename?: 'SeederEntityResponse';
  data?: Maybe<SeederEntity>;
};

export type SeederEntityResponseCollection = {
  __typename?: 'SeederEntityResponseCollection';
  data: Array<SeederEntity>;
  meta: ResponseCollectionMeta;
};

export type SeederFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<SeederFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  finnish?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  mesimabetahalich?: InputMaybe<MesimabetahalichFiltersInput>;
  not?: InputMaybe<SeederFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<SeederFiltersInput>>>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  start?: InputMaybe<DateTimeFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type SeederInput = {
  finnish?: InputMaybe<Scalars['DateTime']['input']>;
  mesimabetahalich?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  start?: InputMaybe<Scalars['DateTime']['input']>;
};

export type SeederRelationResponseCollection = {
  __typename?: 'SeederRelationResponseCollection';
  data: Array<SeederEntity>;
};

export type Sheirut = {
  __typename?: 'Sheirut';
  archived?: Maybe<Scalars['Boolean']['output']>;
  askwants?: Maybe<AskwantRelationResponseCollection>;
  categories?: Maybe<CategoryRelationResponseCollection>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  descrip?: Maybe<Scalars['String']['output']>;
  entryCurrency?: Maybe<Scalars['String']['output']>;
  entryRate?: Maybe<Scalars['Float']['output']>;
  equaliSplited?: Maybe<Scalars['Boolean']['output']>;
  finnishDate?: Maybe<Scalars['DateTime']['output']>;
  forums?: Maybe<ForumRelationResponseCollection>;
  halukas?: Maybe<HalukaRelationResponseCollection>;
  iCanGetMonay?: Maybe<UsersPermissionsUserRelationResponseCollection>;
  iGotIt?: Maybe<Scalars['Boolean']['output']>;
  iGotMoney?: Maybe<Array<Maybe<ComponentProjectsIGotMoney>>>;
  iTransferMoney?: Maybe<Scalars['Boolean']['output']>;
  iTransferedTo?: Maybe<UsersPermissionsUserRelationResponseCollection>;
  isApruved?: Maybe<Scalars['Boolean']['output']>;
  isItOnlyOneInProject?: Maybe<Scalars['Boolean']['output']>;
  isSiteShareIncome?: Maybe<Scalars['Boolean']['output']>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<SheirutRelationResponseCollection>;
  matanot?: Maybe<MatanotEntityResponse>;
  moneyTransfered?: Maybe<Scalars['Boolean']['output']>;
  monters?: Maybe<MonterRelationResponseCollection>;
  name?: Maybe<Scalars['String']['output']>;
  oneTime?: Maybe<Scalars['Boolean']['output']>;
  price?: Maybe<Scalars['Float']['output']>;
  pricingTrack?: Maybe<Enum_Sheirut_Pricingtrack>;
  productExepted?: Maybe<Scalars['Boolean']['output']>;
  project?: Maybe<ProjectEntityResponse>;
  quant?: Maybe<Scalars['Float']['output']>;
  receipt_decisions?: Maybe<DecisionRelationResponseCollection>;
  sales?: Maybe<SaleRelationResponseCollection>;
  sheirut_fulfillments?: Maybe<SheirutFulfillmentRelationResponseCollection>;
  sheirutpend?: Maybe<SheirutpendEntityResponse>;
  site_share_contributions?: Maybe<SiteShareContributionRelationResponseCollection>;
  source_project?: Maybe<ProjectEntityResponse>;
  source_proposals?: Maybe<RatsonRelationResponseCollection>;
  source_tosplit?: Maybe<TosplitEntityResponse>;
  startDate?: Maybe<Scalars['DateTime']['output']>;
  total?: Maybe<Scalars['Float']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_users?: Maybe<UsersPermissionsUserRelationResponseCollection>;
  wants?: Maybe<WantRelationResponseCollection>;
  weFinnish?: Maybe<VoteRelationResponseCollection>;
};


export type SheirutAskwantsArgs = {
  filters?: InputMaybe<AskwantFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SheirutCategoriesArgs = {
  filters?: InputMaybe<CategoryFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SheirutForumsArgs = {
  filters?: InputMaybe<ForumFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SheirutHalukasArgs = {
  filters?: InputMaybe<HalukaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SheirutICanGetMonayArgs = {
  filters?: InputMaybe<UsersPermissionsUserFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SheirutIGotMoneyArgs = {
  filters?: InputMaybe<ComponentProjectsIGotMoneyFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SheirutITransferedToArgs = {
  filters?: InputMaybe<UsersPermissionsUserFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SheirutLocalizationsArgs = {
  filters?: InputMaybe<SheirutFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SheirutMontersArgs = {
  filters?: InputMaybe<MonterFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SheirutReceipt_DecisionsArgs = {
  filters?: InputMaybe<DecisionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SheirutSalesArgs = {
  filters?: InputMaybe<SaleFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SheirutSheirut_FulfillmentsArgs = {
  filters?: InputMaybe<SheirutFulfillmentFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SheirutSite_Share_ContributionsArgs = {
  filters?: InputMaybe<SiteShareContributionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SheirutSource_ProposalsArgs = {
  filters?: InputMaybe<RatsonFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SheirutUsers_Permissions_UsersArgs = {
  filters?: InputMaybe<UsersPermissionsUserFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SheirutWantsArgs = {
  filters?: InputMaybe<WantFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SheirutWeFinnishArgs = {
  filters?: InputMaybe<VoteFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type SheirutEntity = {
  __typename?: 'SheirutEntity';
  attributes?: Maybe<Sheirut>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type SheirutEntityResponse = {
  __typename?: 'SheirutEntityResponse';
  data?: Maybe<SheirutEntity>;
};

export type SheirutEntityResponseCollection = {
  __typename?: 'SheirutEntityResponseCollection';
  data: Array<SheirutEntity>;
  meta: ResponseCollectionMeta;
};

export type SheirutFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<SheirutFiltersInput>>>;
  archived?: InputMaybe<BooleanFilterInput>;
  askwants?: InputMaybe<AskwantFiltersInput>;
  categories?: InputMaybe<CategoryFiltersInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  descrip?: InputMaybe<StringFilterInput>;
  entryCurrency?: InputMaybe<StringFilterInput>;
  entryRate?: InputMaybe<FloatFilterInput>;
  equaliSplited?: InputMaybe<BooleanFilterInput>;
  finnishDate?: InputMaybe<DateTimeFilterInput>;
  forums?: InputMaybe<ForumFiltersInput>;
  halukas?: InputMaybe<HalukaFiltersInput>;
  iCanGetMonay?: InputMaybe<UsersPermissionsUserFiltersInput>;
  iGotIt?: InputMaybe<BooleanFilterInput>;
  iGotMoney?: InputMaybe<ComponentProjectsIGotMoneyFiltersInput>;
  iTransferMoney?: InputMaybe<BooleanFilterInput>;
  iTransferedTo?: InputMaybe<UsersPermissionsUserFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  isApruved?: InputMaybe<BooleanFilterInput>;
  isItOnlyOneInProject?: InputMaybe<BooleanFilterInput>;
  isSiteShareIncome?: InputMaybe<BooleanFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<SheirutFiltersInput>;
  matanot?: InputMaybe<MatanotFiltersInput>;
  moneyTransfered?: InputMaybe<BooleanFilterInput>;
  monters?: InputMaybe<MonterFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<SheirutFiltersInput>;
  oneTime?: InputMaybe<BooleanFilterInput>;
  or?: InputMaybe<Array<InputMaybe<SheirutFiltersInput>>>;
  price?: InputMaybe<FloatFilterInput>;
  pricingTrack?: InputMaybe<StringFilterInput>;
  productExepted?: InputMaybe<BooleanFilterInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  quant?: InputMaybe<FloatFilterInput>;
  receipt_decisions?: InputMaybe<DecisionFiltersInput>;
  sales?: InputMaybe<SaleFiltersInput>;
  sheirut_fulfillments?: InputMaybe<SheirutFulfillmentFiltersInput>;
  sheirutpend?: InputMaybe<SheirutpendFiltersInput>;
  site_share_contributions?: InputMaybe<SiteShareContributionFiltersInput>;
  source_project?: InputMaybe<ProjectFiltersInput>;
  source_proposals?: InputMaybe<RatsonFiltersInput>;
  source_tosplit?: InputMaybe<TosplitFiltersInput>;
  startDate?: InputMaybe<DateTimeFilterInput>;
  total?: InputMaybe<FloatFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_users?: InputMaybe<UsersPermissionsUserFiltersInput>;
  wants?: InputMaybe<WantFiltersInput>;
  weFinnish?: InputMaybe<VoteFiltersInput>;
};

export type SheirutFulfillment = {
  __typename?: 'SheirutFulfillment';
  agreedPrice?: Maybe<Scalars['Float']['output']>;
  atCostEntries?: Maybe<Array<Maybe<ComponentProjectsAtCostEntry>>>;
  cmdm?: Maybe<Array<Maybe<ComponentProjectsConsumedMashabetahalichDeliveries>>>;
  consumedMissionHours?: Maybe<Array<Maybe<ComponentProjectsConsumedMissionHours>>>;
  consumedOpenMU?: Maybe<Array<Maybe<ComponentProjectsConsumedOpenMu>>>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  createdMaaps?: Maybe<MaapEntityResponse>;
  createdMissions?: Maybe<MesimabetahalichEntityResponse>;
  createdPmashes?: Maybe<PmashEntityResponse>;
  maagad_offer?: Maybe<MaagadOfferEntityResponse>;
  matanot?: Maybe<MatanotEntityResponse>;
  participants?: Maybe<Scalars['Int']['output']>;
  process?: Maybe<PartofEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  quantity?: Maybe<Scalars['Float']['output']>;
  sheirut?: Maybe<SheirutEntityResponse>;
  status_process?: Maybe<Enum_Sheirutfulfillment_Status_Process>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};


export type SheirutFulfillmentAtCostEntriesArgs = {
  filters?: InputMaybe<ComponentProjectsAtCostEntryFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SheirutFulfillmentCmdmArgs = {
  filters?: InputMaybe<ComponentProjectsConsumedMashabetahalichDeliveriesFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SheirutFulfillmentConsumedMissionHoursArgs = {
  filters?: InputMaybe<ComponentProjectsConsumedMissionHoursFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SheirutFulfillmentConsumedOpenMuArgs = {
  filters?: InputMaybe<ComponentProjectsConsumedOpenMuFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type SheirutFulfillmentEntity = {
  __typename?: 'SheirutFulfillmentEntity';
  attributes?: Maybe<SheirutFulfillment>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type SheirutFulfillmentEntityResponse = {
  __typename?: 'SheirutFulfillmentEntityResponse';
  data?: Maybe<SheirutFulfillmentEntity>;
};

export type SheirutFulfillmentEntityResponseCollection = {
  __typename?: 'SheirutFulfillmentEntityResponseCollection';
  data: Array<SheirutFulfillmentEntity>;
  meta: ResponseCollectionMeta;
};

export type SheirutFulfillmentFiltersInput = {
  agreedPrice?: InputMaybe<FloatFilterInput>;
  and?: InputMaybe<Array<InputMaybe<SheirutFulfillmentFiltersInput>>>;
  atCostEntries?: InputMaybe<ComponentProjectsAtCostEntryFiltersInput>;
  cmdm?: InputMaybe<ComponentProjectsConsumedMashabetahalichDeliveriesFiltersInput>;
  consumedMissionHours?: InputMaybe<ComponentProjectsConsumedMissionHoursFiltersInput>;
  consumedOpenMU?: InputMaybe<ComponentProjectsConsumedOpenMuFiltersInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  createdMaaps?: InputMaybe<MaapFiltersInput>;
  createdMissions?: InputMaybe<MesimabetahalichFiltersInput>;
  createdPmashes?: InputMaybe<PmashFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  maagad_offer?: InputMaybe<MaagadOfferFiltersInput>;
  matanot?: InputMaybe<MatanotFiltersInput>;
  not?: InputMaybe<SheirutFulfillmentFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<SheirutFulfillmentFiltersInput>>>;
  participants?: InputMaybe<IntFilterInput>;
  process?: InputMaybe<PartofFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  quantity?: InputMaybe<FloatFilterInput>;
  sheirut?: InputMaybe<SheirutFiltersInput>;
  status_process?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type SheirutFulfillmentInput = {
  agreedPrice?: InputMaybe<Scalars['Float']['input']>;
  atCostEntries?: InputMaybe<Array<InputMaybe<ComponentProjectsAtCostEntryInput>>>;
  cmdm?: InputMaybe<Array<InputMaybe<ComponentProjectsConsumedMashabetahalichDeliveriesInput>>>;
  consumedMissionHours?: InputMaybe<Array<InputMaybe<ComponentProjectsConsumedMissionHoursInput>>>;
  consumedOpenMU?: InputMaybe<Array<InputMaybe<ComponentProjectsConsumedOpenMuInput>>>;
  createdMaaps?: InputMaybe<Scalars['ID']['input']>;
  createdMissions?: InputMaybe<Scalars['ID']['input']>;
  createdPmashes?: InputMaybe<Scalars['ID']['input']>;
  maagad_offer?: InputMaybe<Scalars['ID']['input']>;
  matanot?: InputMaybe<Scalars['ID']['input']>;
  participants?: InputMaybe<Scalars['Int']['input']>;
  process?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  quantity?: InputMaybe<Scalars['Float']['input']>;
  sheirut?: InputMaybe<Scalars['ID']['input']>;
  status_process?: InputMaybe<Enum_Sheirutfulfillment_Status_Process>;
};

export type SheirutFulfillmentRelationResponseCollection = {
  __typename?: 'SheirutFulfillmentRelationResponseCollection';
  data: Array<SheirutFulfillmentEntity>;
};

export type SheirutInput = {
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  askwants?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  categories?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  descrip?: InputMaybe<Scalars['String']['input']>;
  entryCurrency?: InputMaybe<Scalars['String']['input']>;
  entryRate?: InputMaybe<Scalars['Float']['input']>;
  equaliSplited?: InputMaybe<Scalars['Boolean']['input']>;
  finnishDate?: InputMaybe<Scalars['DateTime']['input']>;
  forums?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  halukas?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  iCanGetMonay?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  iGotIt?: InputMaybe<Scalars['Boolean']['input']>;
  iGotMoney?: InputMaybe<Array<InputMaybe<ComponentProjectsIGotMoneyInput>>>;
  iTransferMoney?: InputMaybe<Scalars['Boolean']['input']>;
  iTransferedTo?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  isApruved?: InputMaybe<Scalars['Boolean']['input']>;
  isItOnlyOneInProject?: InputMaybe<Scalars['Boolean']['input']>;
  isSiteShareIncome?: InputMaybe<Scalars['Boolean']['input']>;
  matanot?: InputMaybe<Scalars['ID']['input']>;
  moneyTransfered?: InputMaybe<Scalars['Boolean']['input']>;
  monters?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  name?: InputMaybe<Scalars['String']['input']>;
  oneTime?: InputMaybe<Scalars['Boolean']['input']>;
  price?: InputMaybe<Scalars['Float']['input']>;
  pricingTrack?: InputMaybe<Enum_Sheirut_Pricingtrack>;
  productExepted?: InputMaybe<Scalars['Boolean']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  quant?: InputMaybe<Scalars['Float']['input']>;
  receipt_decisions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sales?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sheirut_fulfillments?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sheirutpend?: InputMaybe<Scalars['ID']['input']>;
  site_share_contributions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  source_project?: InputMaybe<Scalars['ID']['input']>;
  source_proposals?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  source_tosplit?: InputMaybe<Scalars['ID']['input']>;
  startDate?: InputMaybe<Scalars['DateTime']['input']>;
  total?: InputMaybe<Scalars['Float']['input']>;
  users_permissions_users?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  wants?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  weFinnish?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type SheirutRelationResponseCollection = {
  __typename?: 'SheirutRelationResponseCollection';
  data: Array<SheirutEntity>;
};

export type Sheirutnego = {
  __typename?: 'Sheirutnego';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  finnishDate?: Maybe<Scalars['DateTime']['output']>;
  isOriginal?: Maybe<Scalars['Boolean']['output']>;
  price?: Maybe<Scalars['Float']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  quant?: Maybe<Scalars['Float']['output']>;
  sheirutpend?: Maybe<SheirutpendEntityResponse>;
  startDate?: Maybe<Scalars['DateTime']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
  vots?: Maybe<Array<Maybe<ComponentProjectsVots>>>;
};


export type SheirutnegoVotsArgs = {
  filters?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type SheirutnegoEntity = {
  __typename?: 'SheirutnegoEntity';
  attributes?: Maybe<Sheirutnego>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type SheirutnegoEntityResponse = {
  __typename?: 'SheirutnegoEntityResponse';
  data?: Maybe<SheirutnegoEntity>;
};

export type SheirutnegoEntityResponseCollection = {
  __typename?: 'SheirutnegoEntityResponseCollection';
  data: Array<SheirutnegoEntity>;
  meta: ResponseCollectionMeta;
};

export type SheirutnegoFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<SheirutnegoFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  finnishDate?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  isOriginal?: InputMaybe<BooleanFilterInput>;
  not?: InputMaybe<SheirutnegoFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<SheirutnegoFiltersInput>>>;
  price?: InputMaybe<FloatFilterInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  quant?: InputMaybe<FloatFilterInput>;
  sheirutpend?: InputMaybe<SheirutpendFiltersInput>;
  startDate?: InputMaybe<DateTimeFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
  vots?: InputMaybe<ComponentProjectsVotsFiltersInput>;
};

export type SheirutnegoInput = {
  finnishDate?: InputMaybe<Scalars['DateTime']['input']>;
  isOriginal?: InputMaybe<Scalars['Boolean']['input']>;
  price?: InputMaybe<Scalars['Float']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  quant?: InputMaybe<Scalars['Float']['input']>;
  sheirutpend?: InputMaybe<Scalars['ID']['input']>;
  startDate?: InputMaybe<Scalars['DateTime']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
  vots?: InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>;
};

export type SheirutnegoRelationResponseCollection = {
  __typename?: 'SheirutnegoRelationResponseCollection';
  data: Array<SheirutnegoEntity>;
};

export type Sheirutpend = {
  __typename?: 'Sheirutpend';
  appruved?: Maybe<Scalars['Boolean']['output']>;
  archived?: Maybe<Scalars['Boolean']['output']>;
  buyerEmail?: Maybe<Scalars['String']['output']>;
  buyerName?: Maybe<Scalars['String']['output']>;
  buyerPhone?: Maybe<Scalars['String']['output']>;
  conditional?: Maybe<Scalars['Boolean']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  departure_bom?: Maybe<Scalars['Boolean']['output']>;
  finnishDate?: Maybe<Scalars['DateTime']['output']>;
  forum?: Maybe<ForumEntityResponse>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<SheirutpendRelationResponseCollection>;
  maagad_offer?: Maybe<MaagadOfferEntityResponse>;
  matanots?: Maybe<MatanotRelationResponseCollection>;
  order?: Maybe<OrderEntityResponse>;
  price?: Maybe<Scalars['Float']['output']>;
  project?: Maybe<ProjectEntityResponse>;
  quant?: Maybe<Scalars['Float']['output']>;
  ratson_proposal?: Maybe<RatsonProposalEntityResponse>;
  sheirut?: Maybe<SheirutEntityResponse>;
  sheirutnegos?: Maybe<SheirutnegoRelationResponseCollection>;
  source?: Maybe<Enum_Sheirutpend_Source>;
  startDate?: Maybe<Scalars['DateTime']['output']>;
  timegrama?: Maybe<TimegramaEntityResponse>;
  total?: Maybe<Scalars['Float']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
  votes?: Maybe<VoteRelationResponseCollection>;
  vots?: Maybe<Array<Maybe<ComponentProjectsVots>>>;
};


export type SheirutpendLocalizationsArgs = {
  filters?: InputMaybe<SheirutpendFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SheirutpendMatanotsArgs = {
  filters?: InputMaybe<MatanotFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SheirutpendSheirutnegosArgs = {
  filters?: InputMaybe<SheirutnegoFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SheirutpendVotesArgs = {
  filters?: InputMaybe<VoteFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SheirutpendVotsArgs = {
  filters?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type SheirutpendEntity = {
  __typename?: 'SheirutpendEntity';
  attributes?: Maybe<Sheirutpend>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type SheirutpendEntityResponse = {
  __typename?: 'SheirutpendEntityResponse';
  data?: Maybe<SheirutpendEntity>;
};

export type SheirutpendEntityResponseCollection = {
  __typename?: 'SheirutpendEntityResponseCollection';
  data: Array<SheirutpendEntity>;
  meta: ResponseCollectionMeta;
};

export type SheirutpendFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<SheirutpendFiltersInput>>>;
  appruved?: InputMaybe<BooleanFilterInput>;
  archived?: InputMaybe<BooleanFilterInput>;
  buyerEmail?: InputMaybe<StringFilterInput>;
  buyerName?: InputMaybe<StringFilterInput>;
  buyerPhone?: InputMaybe<StringFilterInput>;
  conditional?: InputMaybe<BooleanFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  departure_bom?: InputMaybe<BooleanFilterInput>;
  finnishDate?: InputMaybe<DateTimeFilterInput>;
  forum?: InputMaybe<ForumFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<SheirutpendFiltersInput>;
  maagad_offer?: InputMaybe<MaagadOfferFiltersInput>;
  matanots?: InputMaybe<MatanotFiltersInput>;
  not?: InputMaybe<SheirutpendFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<SheirutpendFiltersInput>>>;
  order?: InputMaybe<OrderFiltersInput>;
  price?: InputMaybe<FloatFilterInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  quant?: InputMaybe<FloatFilterInput>;
  ratson_proposal?: InputMaybe<RatsonProposalFiltersInput>;
  sheirut?: InputMaybe<SheirutFiltersInput>;
  sheirutnegos?: InputMaybe<SheirutnegoFiltersInput>;
  source?: InputMaybe<StringFilterInput>;
  startDate?: InputMaybe<DateTimeFilterInput>;
  timegrama?: InputMaybe<TimegramaFiltersInput>;
  total?: InputMaybe<FloatFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
  votes?: InputMaybe<VoteFiltersInput>;
  vots?: InputMaybe<ComponentProjectsVotsFiltersInput>;
};

export type SheirutpendInput = {
  appruved?: InputMaybe<Scalars['Boolean']['input']>;
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  buyerEmail?: InputMaybe<Scalars['String']['input']>;
  buyerName?: InputMaybe<Scalars['String']['input']>;
  buyerPhone?: InputMaybe<Scalars['String']['input']>;
  conditional?: InputMaybe<Scalars['Boolean']['input']>;
  departure_bom?: InputMaybe<Scalars['Boolean']['input']>;
  finnishDate?: InputMaybe<Scalars['DateTime']['input']>;
  forum?: InputMaybe<Scalars['ID']['input']>;
  maagad_offer?: InputMaybe<Scalars['ID']['input']>;
  matanots?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  order?: InputMaybe<Scalars['ID']['input']>;
  price?: InputMaybe<Scalars['Float']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  quant?: InputMaybe<Scalars['Float']['input']>;
  ratson_proposal?: InputMaybe<Scalars['ID']['input']>;
  sheirut?: InputMaybe<Scalars['ID']['input']>;
  sheirutnegos?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  source?: InputMaybe<Enum_Sheirutpend_Source>;
  startDate?: InputMaybe<Scalars['DateTime']['input']>;
  timegrama?: InputMaybe<Scalars['ID']['input']>;
  total?: InputMaybe<Scalars['Float']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
  votes?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  vots?: InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>;
};

export type SheirutpendRelationResponseCollection = {
  __typename?: 'SheirutpendRelationResponseCollection';
  data: Array<SheirutpendEntity>;
};

export type Shift = {
  __typename?: 'Shift';
  assignments?: Maybe<ShiftAssignmentRelationResponseCollection>;
  availabilities?: Maybe<ShiftAvailabilityRelationResponseCollection>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  end: Scalars['DateTime']['output'];
  need?: Maybe<Scalars['Int']['output']>;
  note?: Maybe<Scalars['String']['output']>;
  project?: Maybe<ProjectEntityResponse>;
  roster_period?: Maybe<RosterPeriodEntityResponse>;
  shift_plan?: Maybe<ShiftPlanEntityResponse>;
  slotKey?: Maybe<Scalars['String']['output']>;
  start: Scalars['DateTime']['output'];
  state?: Maybe<Enum_Shift_State>;
  tafkidim?: Maybe<TafkidimEntityResponse>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};


export type ShiftAssignmentsArgs = {
  filters?: InputMaybe<ShiftAssignmentFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ShiftAvailabilitiesArgs = {
  filters?: InputMaybe<ShiftAvailabilityFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type ShiftAssignment = {
  __typename?: 'ShiftAssignment';
  coveredFor?: Maybe<ShiftAssignmentEntityResponse>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  mesimabetahalich?: Maybe<MesimabetahalichEntityResponse>;
  project?: Maybe<ProjectEntityResponse>;
  rank: Scalars['Int']['output'];
  reason?: Maybe<Scalars['String']['output']>;
  releaseReason?: Maybe<Scalars['String']['output']>;
  releasedAt?: Maybe<Scalars['DateTime']['output']>;
  roster_period?: Maybe<RosterPeriodEntityResponse>;
  shift?: Maybe<ShiftEntityResponse>;
  shift_plan?: Maybe<ShiftPlanEntityResponse>;
  source?: Maybe<Enum_Shiftassignment_Source>;
  state?: Maybe<Enum_Shiftassignment_State>;
  timer?: Maybe<TimerEntityResponse>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
};

export type ShiftAssignmentEntity = {
  __typename?: 'ShiftAssignmentEntity';
  attributes?: Maybe<ShiftAssignment>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type ShiftAssignmentEntityResponse = {
  __typename?: 'ShiftAssignmentEntityResponse';
  data?: Maybe<ShiftAssignmentEntity>;
};

export type ShiftAssignmentEntityResponseCollection = {
  __typename?: 'ShiftAssignmentEntityResponseCollection';
  data: Array<ShiftAssignmentEntity>;
  meta: ResponseCollectionMeta;
};

export type ShiftAssignmentFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ShiftAssignmentFiltersInput>>>;
  coveredFor?: InputMaybe<ShiftAssignmentFiltersInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  mesimabetahalich?: InputMaybe<MesimabetahalichFiltersInput>;
  not?: InputMaybe<ShiftAssignmentFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ShiftAssignmentFiltersInput>>>;
  project?: InputMaybe<ProjectFiltersInput>;
  rank?: InputMaybe<IntFilterInput>;
  reason?: InputMaybe<StringFilterInput>;
  releaseReason?: InputMaybe<StringFilterInput>;
  releasedAt?: InputMaybe<DateTimeFilterInput>;
  roster_period?: InputMaybe<RosterPeriodFiltersInput>;
  shift?: InputMaybe<ShiftFiltersInput>;
  shift_plan?: InputMaybe<ShiftPlanFiltersInput>;
  source?: InputMaybe<StringFilterInput>;
  state?: InputMaybe<StringFilterInput>;
  timer?: InputMaybe<TimerFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type ShiftAssignmentInput = {
  coveredFor?: InputMaybe<Scalars['ID']['input']>;
  mesimabetahalich?: InputMaybe<Scalars['ID']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  rank?: InputMaybe<Scalars['Int']['input']>;
  reason?: InputMaybe<Scalars['String']['input']>;
  releaseReason?: InputMaybe<Scalars['String']['input']>;
  releasedAt?: InputMaybe<Scalars['DateTime']['input']>;
  roster_period?: InputMaybe<Scalars['ID']['input']>;
  shift?: InputMaybe<Scalars['ID']['input']>;
  shift_plan?: InputMaybe<Scalars['ID']['input']>;
  source?: InputMaybe<Enum_Shiftassignment_Source>;
  state?: InputMaybe<Enum_Shiftassignment_State>;
  timer?: InputMaybe<Scalars['ID']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
};

export type ShiftAssignmentRelationResponseCollection = {
  __typename?: 'ShiftAssignmentRelationResponseCollection';
  data: Array<ShiftAssignmentEntity>;
};

export type ShiftAvailability = {
  __typename?: 'ShiftAvailability';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  declKey?: Maybe<Scalars['String']['output']>;
  declaredAt: Scalars['DateTime']['output'];
  note?: Maybe<Scalars['String']['output']>;
  prefRank?: Maybe<Scalars['Int']['output']>;
  project?: Maybe<ProjectEntityResponse>;
  shift?: Maybe<ShiftEntityResponse>;
  shift_plan?: Maybe<ShiftPlanEntityResponse>;
  stance: Enum_Shiftavailability_Stance;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
};

export type ShiftAvailabilityEntity = {
  __typename?: 'ShiftAvailabilityEntity';
  attributes?: Maybe<ShiftAvailability>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type ShiftAvailabilityEntityResponse = {
  __typename?: 'ShiftAvailabilityEntityResponse';
  data?: Maybe<ShiftAvailabilityEntity>;
};

export type ShiftAvailabilityEntityResponseCollection = {
  __typename?: 'ShiftAvailabilityEntityResponseCollection';
  data: Array<ShiftAvailabilityEntity>;
  meta: ResponseCollectionMeta;
};

export type ShiftAvailabilityFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ShiftAvailabilityFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  declKey?: InputMaybe<StringFilterInput>;
  declaredAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  not?: InputMaybe<ShiftAvailabilityFiltersInput>;
  note?: InputMaybe<StringFilterInput>;
  or?: InputMaybe<Array<InputMaybe<ShiftAvailabilityFiltersInput>>>;
  prefRank?: InputMaybe<IntFilterInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  shift?: InputMaybe<ShiftFiltersInput>;
  shift_plan?: InputMaybe<ShiftPlanFiltersInput>;
  stance?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type ShiftAvailabilityInput = {
  declKey?: InputMaybe<Scalars['String']['input']>;
  declaredAt?: InputMaybe<Scalars['DateTime']['input']>;
  note?: InputMaybe<Scalars['String']['input']>;
  prefRank?: InputMaybe<Scalars['Int']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  shift?: InputMaybe<Scalars['ID']['input']>;
  shift_plan?: InputMaybe<Scalars['ID']['input']>;
  stance?: InputMaybe<Enum_Shiftavailability_Stance>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
};

export type ShiftAvailabilityRelationResponseCollection = {
  __typename?: 'ShiftAvailabilityRelationResponseCollection';
  data: Array<ShiftAvailabilityEntity>;
};

export type ShiftEntity = {
  __typename?: 'ShiftEntity';
  attributes?: Maybe<Shift>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type ShiftEntityResponse = {
  __typename?: 'ShiftEntityResponse';
  data?: Maybe<ShiftEntity>;
};

export type ShiftEntityResponseCollection = {
  __typename?: 'ShiftEntityResponseCollection';
  data: Array<ShiftEntity>;
  meta: ResponseCollectionMeta;
};

export type ShiftFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ShiftFiltersInput>>>;
  assignments?: InputMaybe<ShiftAssignmentFiltersInput>;
  availabilities?: InputMaybe<ShiftAvailabilityFiltersInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  end?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  need?: InputMaybe<IntFilterInput>;
  not?: InputMaybe<ShiftFiltersInput>;
  note?: InputMaybe<StringFilterInput>;
  or?: InputMaybe<Array<InputMaybe<ShiftFiltersInput>>>;
  project?: InputMaybe<ProjectFiltersInput>;
  roster_period?: InputMaybe<RosterPeriodFiltersInput>;
  shift_plan?: InputMaybe<ShiftPlanFiltersInput>;
  slotKey?: InputMaybe<StringFilterInput>;
  start?: InputMaybe<DateTimeFilterInput>;
  state?: InputMaybe<StringFilterInput>;
  tafkidim?: InputMaybe<TafkidimFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type ShiftInput = {
  assignments?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  availabilities?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  end?: InputMaybe<Scalars['DateTime']['input']>;
  need?: InputMaybe<Scalars['Int']['input']>;
  note?: InputMaybe<Scalars['String']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  roster_period?: InputMaybe<Scalars['ID']['input']>;
  shift_plan?: InputMaybe<Scalars['ID']['input']>;
  slotKey?: InputMaybe<Scalars['String']['input']>;
  start?: InputMaybe<Scalars['DateTime']['input']>;
  state?: InputMaybe<Enum_Shift_State>;
  tafkidim?: InputMaybe<Scalars['ID']['input']>;
};

export type ShiftPlan = {
  __typename?: 'ShiftPlan';
  archived?: Maybe<Scalars['Boolean']['output']>;
  balanceCache?: Maybe<Scalars['JSON']['output']>;
  carryDecay?: Maybe<Scalars['Float']['output']>;
  closeOffsetHours?: Maybe<Scalars['Int']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  cycleDays?: Maybe<Scalars['Int']['output']>;
  declareOpenDays?: Maybe<Scalars['Int']['output']>;
  draftWindowHours?: Maybe<Scalars['Int']['output']>;
  fairness?: Maybe<Enum_Shiftplan_Fairness>;
  horizonDays?: Maybe<Scalars['Int']['output']>;
  lifecycle?: Maybe<Enum_Shiftplan_Lifecycle>;
  maxBackups?: Maybe<Scalars['Int']['output']>;
  minRestHours?: Maybe<Scalars['Int']['output']>;
  mission?: Maybe<MissionEntityResponse>;
  name?: Maybe<Scalars['String']['output']>;
  open_mission?: Maybe<OpenMissionEntityResponse>;
  pattern?: Maybe<Scalars['JSON']['output']>;
  pendm?: Maybe<PendmEntityResponse>;
  project?: Maybe<ProjectEntityResponse>;
  roster_periods?: Maybe<RosterPeriodRelationResponseCollection>;
  shifts?: Maybe<ShiftRelationResponseCollection>;
  status?: Maybe<Enum_Shiftplan_Status>;
  timezone?: Maybe<Scalars['String']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};


export type ShiftPlanRoster_PeriodsArgs = {
  filters?: InputMaybe<RosterPeriodFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ShiftPlanShiftsArgs = {
  filters?: InputMaybe<ShiftFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type ShiftPlanEntity = {
  __typename?: 'ShiftPlanEntity';
  attributes?: Maybe<ShiftPlan>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type ShiftPlanEntityResponse = {
  __typename?: 'ShiftPlanEntityResponse';
  data?: Maybe<ShiftPlanEntity>;
};

export type ShiftPlanEntityResponseCollection = {
  __typename?: 'ShiftPlanEntityResponseCollection';
  data: Array<ShiftPlanEntity>;
  meta: ResponseCollectionMeta;
};

export type ShiftPlanFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<ShiftPlanFiltersInput>>>;
  archived?: InputMaybe<BooleanFilterInput>;
  balanceCache?: InputMaybe<JsonFilterInput>;
  carryDecay?: InputMaybe<FloatFilterInput>;
  closeOffsetHours?: InputMaybe<IntFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  cycleDays?: InputMaybe<IntFilterInput>;
  declareOpenDays?: InputMaybe<IntFilterInput>;
  draftWindowHours?: InputMaybe<IntFilterInput>;
  fairness?: InputMaybe<StringFilterInput>;
  horizonDays?: InputMaybe<IntFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  lifecycle?: InputMaybe<StringFilterInput>;
  maxBackups?: InputMaybe<IntFilterInput>;
  minRestHours?: InputMaybe<IntFilterInput>;
  mission?: InputMaybe<MissionFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<ShiftPlanFiltersInput>;
  open_mission?: InputMaybe<OpenMissionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ShiftPlanFiltersInput>>>;
  pattern?: InputMaybe<JsonFilterInput>;
  pendm?: InputMaybe<PendmFiltersInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  roster_periods?: InputMaybe<RosterPeriodFiltersInput>;
  shifts?: InputMaybe<ShiftFiltersInput>;
  status?: InputMaybe<StringFilterInput>;
  timezone?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type ShiftPlanInput = {
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  balanceCache?: InputMaybe<Scalars['JSON']['input']>;
  carryDecay?: InputMaybe<Scalars['Float']['input']>;
  closeOffsetHours?: InputMaybe<Scalars['Int']['input']>;
  cycleDays?: InputMaybe<Scalars['Int']['input']>;
  declareOpenDays?: InputMaybe<Scalars['Int']['input']>;
  draftWindowHours?: InputMaybe<Scalars['Int']['input']>;
  fairness?: InputMaybe<Enum_Shiftplan_Fairness>;
  horizonDays?: InputMaybe<Scalars['Int']['input']>;
  lifecycle?: InputMaybe<Enum_Shiftplan_Lifecycle>;
  maxBackups?: InputMaybe<Scalars['Int']['input']>;
  minRestHours?: InputMaybe<Scalars['Int']['input']>;
  mission?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  open_mission?: InputMaybe<Scalars['ID']['input']>;
  pattern?: InputMaybe<Scalars['JSON']['input']>;
  pendm?: InputMaybe<Scalars['ID']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  roster_periods?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  shifts?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  status?: InputMaybe<Enum_Shiftplan_Status>;
  timezone?: InputMaybe<Scalars['String']['input']>;
};

export type ShiftPlanRelationResponseCollection = {
  __typename?: 'ShiftPlanRelationResponseCollection';
  data: Array<ShiftPlanEntity>;
};

export type ShiftRelationResponseCollection = {
  __typename?: 'ShiftRelationResponseCollection';
  data: Array<ShiftEntity>;
};

export type Sidur = {
  __typename?: 'Sidur';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  lemi?: Maybe<Scalars['String']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type SidurEntity = {
  __typename?: 'SidurEntity';
  attributes?: Maybe<Sidur>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type SidurEntityResponse = {
  __typename?: 'SidurEntityResponse';
  data?: Maybe<SidurEntity>;
};

export type SidurEntityResponseCollection = {
  __typename?: 'SidurEntityResponseCollection';
  data: Array<SidurEntity>;
  meta: ResponseCollectionMeta;
};

export type SidurFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<SidurFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  lemi?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<SidurFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<SidurFiltersInput>>>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type SidurInput = {
  lemi?: InputMaybe<Scalars['String']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
};

export type SiteReport = {
  __typename?: 'SiteReport';
  context?: Maybe<Scalars['JSON']['output']>;
  contextUntil?: Maybe<Scalars['DateTime']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  description?: Maybe<Scalars['String']['output']>;
  lang?: Maybe<Scalars['String']['output']>;
  page?: Maybe<Scalars['String']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  status?: Maybe<Enum_Sitereport_Status>;
  type?: Maybe<Enum_Sitereport_Type>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  userEmail?: Maybe<Scalars['String']['output']>;
  userId?: Maybe<Scalars['String']['output']>;
  userName?: Maybe<Scalars['String']['output']>;
};

export type SiteReportEntity = {
  __typename?: 'SiteReportEntity';
  attributes?: Maybe<SiteReport>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type SiteReportEntityResponse = {
  __typename?: 'SiteReportEntityResponse';
  data?: Maybe<SiteReportEntity>;
};

export type SiteReportEntityResponseCollection = {
  __typename?: 'SiteReportEntityResponseCollection';
  data: Array<SiteReportEntity>;
  meta: ResponseCollectionMeta;
};

export type SiteReportFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<SiteReportFiltersInput>>>;
  context?: InputMaybe<JsonFilterInput>;
  contextUntil?: InputMaybe<DateTimeFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  description?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  lang?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<SiteReportFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<SiteReportFiltersInput>>>;
  page?: InputMaybe<StringFilterInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  status?: InputMaybe<StringFilterInput>;
  type?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  userEmail?: InputMaybe<StringFilterInput>;
  userId?: InputMaybe<StringFilterInput>;
  userName?: InputMaybe<StringFilterInput>;
};

export type SiteReportInput = {
  context?: InputMaybe<Scalars['JSON']['input']>;
  contextUntil?: InputMaybe<Scalars['DateTime']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  lang?: InputMaybe<Scalars['String']['input']>;
  page?: InputMaybe<Scalars['String']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  status?: InputMaybe<Enum_Sitereport_Status>;
  type?: InputMaybe<Enum_Sitereport_Type>;
  userEmail?: InputMaybe<Scalars['String']['input']>;
  userId?: InputMaybe<Scalars['String']['input']>;
  userName?: InputMaybe<Scalars['String']['input']>;
};

export type SiteShareContribution = {
  __typename?: 'SiteShareContribution';
  amount?: Maybe<Scalars['Float']['output']>;
  basisAmount?: Maybe<Scalars['Float']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  des_status?: Maybe<Enum_Sitesharecontribution_Des_Status>;
  direction?: Maybe<Enum_Sitesharecontribution_Direction>;
  haluka?: Maybe<HalukaEntityResponse>;
  matbea?: Maybe<MatbeaEntityResponse>;
  project?: Maybe<ProjectEntityResponse>;
  proposedAmount?: Maybe<Scalars['Float']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  reason?: Maybe<Scalars['String']['output']>;
  recive_project?: Maybe<ProjectEntityResponse>;
  sheirut?: Maybe<SheirutEntityResponse>;
  tosplit?: Maybe<TosplitEntityResponse>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
};

export type SiteShareContributionEntity = {
  __typename?: 'SiteShareContributionEntity';
  attributes?: Maybe<SiteShareContribution>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type SiteShareContributionEntityResponse = {
  __typename?: 'SiteShareContributionEntityResponse';
  data?: Maybe<SiteShareContributionEntity>;
};

export type SiteShareContributionEntityResponseCollection = {
  __typename?: 'SiteShareContributionEntityResponseCollection';
  data: Array<SiteShareContributionEntity>;
  meta: ResponseCollectionMeta;
};

export type SiteShareContributionFiltersInput = {
  amount?: InputMaybe<FloatFilterInput>;
  and?: InputMaybe<Array<InputMaybe<SiteShareContributionFiltersInput>>>;
  basisAmount?: InputMaybe<FloatFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  des_status?: InputMaybe<StringFilterInput>;
  direction?: InputMaybe<StringFilterInput>;
  haluka?: InputMaybe<HalukaFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  matbea?: InputMaybe<MatbeaFiltersInput>;
  not?: InputMaybe<SiteShareContributionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<SiteShareContributionFiltersInput>>>;
  project?: InputMaybe<ProjectFiltersInput>;
  proposedAmount?: InputMaybe<FloatFilterInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  reason?: InputMaybe<StringFilterInput>;
  recive_project?: InputMaybe<ProjectFiltersInput>;
  sheirut?: InputMaybe<SheirutFiltersInput>;
  tosplit?: InputMaybe<TosplitFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type SiteShareContributionInput = {
  amount?: InputMaybe<Scalars['Float']['input']>;
  basisAmount?: InputMaybe<Scalars['Float']['input']>;
  des_status?: InputMaybe<Enum_Sitesharecontribution_Des_Status>;
  direction?: InputMaybe<Enum_Sitesharecontribution_Direction>;
  haluka?: InputMaybe<Scalars['ID']['input']>;
  matbea?: InputMaybe<Scalars['ID']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  proposedAmount?: InputMaybe<Scalars['Float']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  reason?: InputMaybe<Scalars['String']['input']>;
  recive_project?: InputMaybe<Scalars['ID']['input']>;
  sheirut?: InputMaybe<Scalars['ID']['input']>;
  tosplit?: InputMaybe<Scalars['ID']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
};

export type SiteShareContributionRelationResponseCollection = {
  __typename?: 'SiteShareContributionRelationResponseCollection';
  data: Array<SiteShareContributionEntity>;
};

export type Skill = {
  __typename?: 'Skill';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  descrip?: Maybe<Scalars['String']['output']>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<SkillRelationResponseCollection>;
  missions?: Maybe<MissionRelationResponseCollection>;
  negopendmissions?: Maybe<NegopendmissionRelationResponseCollection>;
  open_missions?: Maybe<OpenMissionRelationResponseCollection>;
  pendms?: Maybe<PendmRelationResponseCollection>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  skillName: Scalars['String']['output'];
  tafkidims?: Maybe<TafkidimRelationResponseCollection>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users?: Maybe<UsersPermissionsUserRelationResponseCollection>;
};


export type SkillLocalizationsArgs = {
  filters?: InputMaybe<SkillFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SkillMissionsArgs = {
  filters?: InputMaybe<MissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SkillNegopendmissionsArgs = {
  filters?: InputMaybe<NegopendmissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SkillOpen_MissionsArgs = {
  filters?: InputMaybe<OpenMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SkillPendmsArgs = {
  filters?: InputMaybe<PendmFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SkillTafkidimsArgs = {
  filters?: InputMaybe<TafkidimFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SkillUsersArgs = {
  filters?: InputMaybe<UsersPermissionsUserFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type SkillEntity = {
  __typename?: 'SkillEntity';
  attributes?: Maybe<Skill>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type SkillEntityResponse = {
  __typename?: 'SkillEntityResponse';
  data?: Maybe<SkillEntity>;
};

export type SkillEntityResponseCollection = {
  __typename?: 'SkillEntityResponseCollection';
  data: Array<SkillEntity>;
  meta: ResponseCollectionMeta;
};

export type SkillFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<SkillFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  descrip?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<SkillFiltersInput>;
  missions?: InputMaybe<MissionFiltersInput>;
  negopendmissions?: InputMaybe<NegopendmissionFiltersInput>;
  not?: InputMaybe<SkillFiltersInput>;
  open_missions?: InputMaybe<OpenMissionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<SkillFiltersInput>>>;
  pendms?: InputMaybe<PendmFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  skillName?: InputMaybe<StringFilterInput>;
  tafkidims?: InputMaybe<TafkidimFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type SkillInput = {
  descrip?: InputMaybe<Scalars['String']['input']>;
  missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  negopendmissions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  open_missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pendms?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  skillName?: InputMaybe<Scalars['String']['input']>;
  tafkidims?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  users?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type SkillRelationResponseCollection = {
  __typename?: 'SkillRelationResponseCollection';
  data: Array<SkillEntity>;
};

export type Solution = {
  __typename?: 'Solution';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  deas?: Maybe<DeaRelationResponseCollection>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};


export type SolutionDeasArgs = {
  filters?: InputMaybe<DeaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type SolutionEntity = {
  __typename?: 'SolutionEntity';
  attributes?: Maybe<Solution>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type SolutionEntityResponse = {
  __typename?: 'SolutionEntityResponse';
  data?: Maybe<SolutionEntity>;
};

export type SolutionEntityResponseCollection = {
  __typename?: 'SolutionEntityResponseCollection';
  data: Array<SolutionEntity>;
  meta: ResponseCollectionMeta;
};

export type SolutionFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<SolutionFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  deas?: InputMaybe<DeaFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  not?: InputMaybe<SolutionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<SolutionFiltersInput>>>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type SolutionInput = {
  deas?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
};

export type SolutionRelationResponseCollection = {
  __typename?: 'SolutionRelationResponseCollection';
  data: Array<SolutionEntity>;
};

export type Sp = {
  __typename?: 'Sp';
  archived: Scalars['Boolean']['output'];
  askms?: Maybe<AskmRelationResponseCollection>;
  availability?: Maybe<Enum_Sp_Availability>;
  capacity?: Maybe<Scalars['Int']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  declinedm?: Maybe<OpenMashaabimEntityResponse>;
  descrip?: Maybe<Scalars['String']['output']>;
  fdate?: Maybe<Scalars['DateTime']['output']>;
  granularity?: Maybe<Enum_Sp_Granularity>;
  kindOf?: Maybe<Enum_Sp_Kindof>;
  leadTimeHours?: Maybe<Scalars['Int']['output']>;
  linkto?: Maybe<Scalars['String']['output']>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<SpRelationResponseCollection>;
  location?: Maybe<ComponentNewLocation>;
  maaps?: Maybe<MaapRelationResponseCollection>;
  mashaabim?: Maybe<MashaabimEntityResponse>;
  matanot?: Maybe<MatanotEntityResponse>;
  mode?: Maybe<ModeEntityResponse>;
  myp?: Maybe<Scalars['Float']['output']>;
  name?: Maybe<Scalars['String']['output']>;
  offerScope?: Maybe<Enum_Sp_Offerscope>;
  openask?: Maybe<OpenMashaabimEntityResponse>;
  panui?: Maybe<Scalars['Boolean']['output']>;
  pics?: Maybe<UploadFileRelationResponseCollection>;
  price?: Maybe<Scalars['Float']['output']>;
  project?: Maybe<ProjectEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  resource_bookings?: Maybe<ResourceBookingRelationResponseCollection>;
  rikmash?: Maybe<RikmashEntityResponse>;
  sdate?: Maybe<Scalars['DateTime']['output']>;
  splited?: Maybe<Scalars['Boolean']['output']>;
  spnot?: Maybe<Scalars['String']['output']>;
  unit?: Maybe<Scalars['Float']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
  yat?: Maybe<YatEntityResponse>;
};


export type SpAskmsArgs = {
  filters?: InputMaybe<AskmFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SpLocalizationsArgs = {
  filters?: InputMaybe<SpFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SpMaapsArgs = {
  filters?: InputMaybe<MaapFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SpPicsArgs = {
  filters?: InputMaybe<UploadFileFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type SpResource_BookingsArgs = {
  filters?: InputMaybe<ResourceBookingFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type SpEntity = {
  __typename?: 'SpEntity';
  attributes?: Maybe<Sp>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type SpEntityResponse = {
  __typename?: 'SpEntityResponse';
  data?: Maybe<SpEntity>;
};

export type SpEntityResponseCollection = {
  __typename?: 'SpEntityResponseCollection';
  data: Array<SpEntity>;
  meta: ResponseCollectionMeta;
};

export type SpFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<SpFiltersInput>>>;
  archived?: InputMaybe<BooleanFilterInput>;
  askms?: InputMaybe<AskmFiltersInput>;
  availability?: InputMaybe<StringFilterInput>;
  capacity?: InputMaybe<IntFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  declinedm?: InputMaybe<OpenMashaabimFiltersInput>;
  descrip?: InputMaybe<StringFilterInput>;
  fdate?: InputMaybe<DateTimeFilterInput>;
  granularity?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  kindOf?: InputMaybe<StringFilterInput>;
  leadTimeHours?: InputMaybe<IntFilterInput>;
  linkto?: InputMaybe<StringFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<SpFiltersInput>;
  location?: InputMaybe<ComponentNewLocationFiltersInput>;
  maaps?: InputMaybe<MaapFiltersInput>;
  mashaabim?: InputMaybe<MashaabimFiltersInput>;
  matanot?: InputMaybe<MatanotFiltersInput>;
  mode?: InputMaybe<ModeFiltersInput>;
  myp?: InputMaybe<FloatFilterInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<SpFiltersInput>;
  offerScope?: InputMaybe<StringFilterInput>;
  openask?: InputMaybe<OpenMashaabimFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<SpFiltersInput>>>;
  panui?: InputMaybe<BooleanFilterInput>;
  price?: InputMaybe<FloatFilterInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  resource_bookings?: InputMaybe<ResourceBookingFiltersInput>;
  rikmash?: InputMaybe<RikmashFiltersInput>;
  sdate?: InputMaybe<DateTimeFilterInput>;
  splited?: InputMaybe<BooleanFilterInput>;
  spnot?: InputMaybe<StringFilterInput>;
  unit?: InputMaybe<FloatFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
  yat?: InputMaybe<YatFiltersInput>;
};

export type SpInput = {
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  askms?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  availability?: InputMaybe<Enum_Sp_Availability>;
  capacity?: InputMaybe<Scalars['Int']['input']>;
  declinedm?: InputMaybe<Scalars['ID']['input']>;
  descrip?: InputMaybe<Scalars['String']['input']>;
  fdate?: InputMaybe<Scalars['DateTime']['input']>;
  granularity?: InputMaybe<Enum_Sp_Granularity>;
  kindOf?: InputMaybe<Enum_Sp_Kindof>;
  leadTimeHours?: InputMaybe<Scalars['Int']['input']>;
  linkto?: InputMaybe<Scalars['String']['input']>;
  location?: InputMaybe<ComponentNewLocationInput>;
  maaps?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  mashaabim?: InputMaybe<Scalars['ID']['input']>;
  matanot?: InputMaybe<Scalars['ID']['input']>;
  mode?: InputMaybe<Scalars['ID']['input']>;
  myp?: InputMaybe<Scalars['Float']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  offerScope?: InputMaybe<Enum_Sp_Offerscope>;
  openask?: InputMaybe<Scalars['ID']['input']>;
  panui?: InputMaybe<Scalars['Boolean']['input']>;
  pics?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  price?: InputMaybe<Scalars['Float']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  resource_bookings?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  rikmash?: InputMaybe<Scalars['ID']['input']>;
  sdate?: InputMaybe<Scalars['DateTime']['input']>;
  splited?: InputMaybe<Scalars['Boolean']['input']>;
  spnot?: InputMaybe<Scalars['String']['input']>;
  unit?: InputMaybe<Scalars['Float']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
  yat?: InputMaybe<Scalars['ID']['input']>;
};

export type SpRelationResponseCollection = {
  __typename?: 'SpRelationResponseCollection';
  data: Array<SpEntity>;
};

export type SpaceDoc = {
  __typename?: 'SpaceDoc';
  archived?: Maybe<Scalars['Boolean']['output']>;
  body?: Maybe<Scalars['String']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  file?: Maybe<UploadFileEntityResponse>;
  fileName?: Maybe<Scalars['String']['output']>;
  folder?: Maybe<Scalars['String']['output']>;
  kind?: Maybe<Enum_Spacedoc_Kind>;
  mime?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  note?: Maybe<Scalars['String']['output']>;
  project?: Maybe<ProjectEntityResponse>;
  sha256?: Maybe<Scalars['String']['output']>;
  showTo?: Maybe<Enum_Spacedoc_Showto>;
  size?: Maybe<Scalars['Int']['output']>;
  storageKey?: Maybe<Scalars['String']['output']>;
  tafkidim?: Maybe<TafkidimEntityResponse>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  uploadedBy?: Maybe<UsersPermissionsUserEntityResponse>;
  url?: Maybe<Scalars['String']['output']>;
};

export type SpaceDocEntity = {
  __typename?: 'SpaceDocEntity';
  attributes?: Maybe<SpaceDoc>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type SpaceDocEntityResponse = {
  __typename?: 'SpaceDocEntityResponse';
  data?: Maybe<SpaceDocEntity>;
};

export type SpaceDocEntityResponseCollection = {
  __typename?: 'SpaceDocEntityResponseCollection';
  data: Array<SpaceDocEntity>;
  meta: ResponseCollectionMeta;
};

export type SpaceDocFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<SpaceDocFiltersInput>>>;
  archived?: InputMaybe<BooleanFilterInput>;
  body?: InputMaybe<StringFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  fileName?: InputMaybe<StringFilterInput>;
  folder?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  kind?: InputMaybe<StringFilterInput>;
  mime?: InputMaybe<StringFilterInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<SpaceDocFiltersInput>;
  note?: InputMaybe<StringFilterInput>;
  or?: InputMaybe<Array<InputMaybe<SpaceDocFiltersInput>>>;
  project?: InputMaybe<ProjectFiltersInput>;
  sha256?: InputMaybe<StringFilterInput>;
  showTo?: InputMaybe<StringFilterInput>;
  size?: InputMaybe<IntFilterInput>;
  storageKey?: InputMaybe<StringFilterInput>;
  tafkidim?: InputMaybe<TafkidimFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  uploadedBy?: InputMaybe<UsersPermissionsUserFiltersInput>;
  url?: InputMaybe<StringFilterInput>;
};

export type SpaceDocInput = {
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  body?: InputMaybe<Scalars['String']['input']>;
  file?: InputMaybe<Scalars['ID']['input']>;
  fileName?: InputMaybe<Scalars['String']['input']>;
  folder?: InputMaybe<Scalars['String']['input']>;
  kind?: InputMaybe<Enum_Spacedoc_Kind>;
  mime?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  note?: InputMaybe<Scalars['String']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  sha256?: InputMaybe<Scalars['String']['input']>;
  showTo?: InputMaybe<Enum_Spacedoc_Showto>;
  size?: InputMaybe<Scalars['Int']['input']>;
  storageKey?: InputMaybe<Scalars['String']['input']>;
  tafkidim?: InputMaybe<Scalars['ID']['input']>;
  uploadedBy?: InputMaybe<Scalars['ID']['input']>;
  url?: InputMaybe<Scalars['String']['input']>;
};

export type SpaceDocRelationResponseCollection = {
  __typename?: 'SpaceDocRelationResponseCollection';
  data: Array<SpaceDocEntity>;
};

export type StipendPayment = {
  __typename?: 'StipendPayment';
  amount?: Maybe<Scalars['Float']['output']>;
  confirmedAt?: Maybe<Scalars['DateTime']['output']>;
  confirmedBy?: Maybe<Enum_Stipendpayment_Confirmedby>;
  costShare?: Maybe<Scalars['Float']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  cycleEnd?: Maybe<Scalars['DateTime']['output']>;
  cycleStart?: Maybe<Scalars['DateTime']['output']>;
  entryCurrency?: Maybe<Scalars['String']['output']>;
  entryRate?: Maybe<Scalars['Float']['output']>;
  equityCredit?: Maybe<Scalars['Float']['output']>;
  equityDebit?: Maybe<Scalars['Float']['output']>;
  equityMultiplier?: Maybe<Scalars['Float']['output']>;
  funder?: Maybe<UsersPermissionsUserEntityResponse>;
  haluka?: Maybe<HalukaEntityResponse>;
  hours?: Maybe<Scalars['Float']['output']>;
  matbea?: Maybe<MatbeaEntityResponse>;
  mode?: Maybe<Enum_Stipendpayment_Mode>;
  note?: Maybe<Scalars['String']['output']>;
  project?: Maybe<ProjectEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  recipient?: Maybe<UsersPermissionsUserEntityResponse>;
  repaid?: Maybe<Scalars['Float']['output']>;
  status?: Maybe<Enum_Stipendpayment_Status>;
  stipendRate?: Maybe<Scalars['Float']['output']>;
  stipend_pledge?: Maybe<StipendPledgeEntityResponse>;
  stipend_program?: Maybe<StipendProgramEntityResponse>;
  timegrama?: Maybe<TimegramaEntityResponse>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type StipendPaymentEntity = {
  __typename?: 'StipendPaymentEntity';
  attributes?: Maybe<StipendPayment>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type StipendPaymentEntityResponse = {
  __typename?: 'StipendPaymentEntityResponse';
  data?: Maybe<StipendPaymentEntity>;
};

export type StipendPaymentEntityResponseCollection = {
  __typename?: 'StipendPaymentEntityResponseCollection';
  data: Array<StipendPaymentEntity>;
  meta: ResponseCollectionMeta;
};

export type StipendPaymentFiltersInput = {
  amount?: InputMaybe<FloatFilterInput>;
  and?: InputMaybe<Array<InputMaybe<StipendPaymentFiltersInput>>>;
  confirmedAt?: InputMaybe<DateTimeFilterInput>;
  confirmedBy?: InputMaybe<StringFilterInput>;
  costShare?: InputMaybe<FloatFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  cycleEnd?: InputMaybe<DateTimeFilterInput>;
  cycleStart?: InputMaybe<DateTimeFilterInput>;
  entryCurrency?: InputMaybe<StringFilterInput>;
  entryRate?: InputMaybe<FloatFilterInput>;
  equityCredit?: InputMaybe<FloatFilterInput>;
  equityDebit?: InputMaybe<FloatFilterInput>;
  equityMultiplier?: InputMaybe<FloatFilterInput>;
  funder?: InputMaybe<UsersPermissionsUserFiltersInput>;
  haluka?: InputMaybe<HalukaFiltersInput>;
  hours?: InputMaybe<FloatFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  matbea?: InputMaybe<MatbeaFiltersInput>;
  mode?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<StipendPaymentFiltersInput>;
  note?: InputMaybe<StringFilterInput>;
  or?: InputMaybe<Array<InputMaybe<StipendPaymentFiltersInput>>>;
  project?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  recipient?: InputMaybe<UsersPermissionsUserFiltersInput>;
  repaid?: InputMaybe<FloatFilterInput>;
  status?: InputMaybe<StringFilterInput>;
  stipendRate?: InputMaybe<FloatFilterInput>;
  stipend_pledge?: InputMaybe<StipendPledgeFiltersInput>;
  stipend_program?: InputMaybe<StipendProgramFiltersInput>;
  timegrama?: InputMaybe<TimegramaFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type StipendPaymentInput = {
  amount?: InputMaybe<Scalars['Float']['input']>;
  confirmedAt?: InputMaybe<Scalars['DateTime']['input']>;
  confirmedBy?: InputMaybe<Enum_Stipendpayment_Confirmedby>;
  costShare?: InputMaybe<Scalars['Float']['input']>;
  cycleEnd?: InputMaybe<Scalars['DateTime']['input']>;
  cycleStart?: InputMaybe<Scalars['DateTime']['input']>;
  entryCurrency?: InputMaybe<Scalars['String']['input']>;
  entryRate?: InputMaybe<Scalars['Float']['input']>;
  equityCredit?: InputMaybe<Scalars['Float']['input']>;
  equityDebit?: InputMaybe<Scalars['Float']['input']>;
  equityMultiplier?: InputMaybe<Scalars['Float']['input']>;
  funder?: InputMaybe<Scalars['ID']['input']>;
  haluka?: InputMaybe<Scalars['ID']['input']>;
  hours?: InputMaybe<Scalars['Float']['input']>;
  matbea?: InputMaybe<Scalars['ID']['input']>;
  mode?: InputMaybe<Enum_Stipendpayment_Mode>;
  note?: InputMaybe<Scalars['String']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  recipient?: InputMaybe<Scalars['ID']['input']>;
  repaid?: InputMaybe<Scalars['Float']['input']>;
  status?: InputMaybe<Enum_Stipendpayment_Status>;
  stipendRate?: InputMaybe<Scalars['Float']['input']>;
  stipend_pledge?: InputMaybe<Scalars['ID']['input']>;
  stipend_program?: InputMaybe<Scalars['ID']['input']>;
  timegrama?: InputMaybe<Scalars['ID']['input']>;
};

export type StipendPaymentRelationResponseCollection = {
  __typename?: 'StipendPaymentRelationResponseCollection';
  data: Array<StipendPaymentEntity>;
};

export type StipendPledge = {
  __typename?: 'StipendPledge';
  costShare?: Maybe<Scalars['Float']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  cycleSize?: Maybe<Scalars['Int']['output']>;
  decision?: Maybe<DecisionEntityResponse>;
  descrip?: Maybe<Scalars['String']['output']>;
  end?: Maybe<Scalars['DateTime']['output']>;
  entryCurrency?: Maybe<Scalars['String']['output']>;
  entryRate?: Maybe<Scalars['Float']['output']>;
  equityMultiplier?: Maybe<Scalars['Float']['output']>;
  funder?: Maybe<UsersPermissionsUserEntityResponse>;
  initiatedBy?: Maybe<Enum_Stipendpledge_Initiatedby>;
  lastSettledAt?: Maybe<Scalars['DateTime']['output']>;
  mashabetahalich?: Maybe<MashabetahalichEntityResponse>;
  matbea?: Maybe<MatbeaEntityResponse>;
  mesimabetahaliches?: Maybe<MesimabetahalichRelationResponseCollection>;
  mode?: Maybe<Enum_Stipendpledge_Mode>;
  monthlyCap?: Maybe<Scalars['Float']['output']>;
  noticeCycles?: Maybe<Scalars['Int']['output']>;
  open_missions?: Maybe<OpenMissionRelationResponseCollection>;
  paidTotal?: Maybe<Scalars['Float']['output']>;
  project?: Maybe<ProjectEntityResponse>;
  proposedBy?: Maybe<UsersPermissionsUserEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  recipient?: Maybe<UsersPermissionsUserEntityResponse>;
  recourse?: Maybe<Enum_Stipendpledge_Recourse>;
  revenueTrigger?: Maybe<Scalars['Float']['output']>;
  scope?: Maybe<Enum_Stipendpledge_Scope>;
  start?: Maybe<Scalars['DateTime']['output']>;
  status?: Maybe<Enum_Stipendpledge_Status>;
  stipendRate?: Maybe<Scalars['Float']['output']>;
  stipend_payments?: Maybe<StipendPaymentRelationResponseCollection>;
  stipend_program?: Maybe<StipendProgramEntityResponse>;
  totalCap?: Maybe<Scalars['Float']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};


export type StipendPledgeMesimabetahalichesArgs = {
  filters?: InputMaybe<MesimabetahalichFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type StipendPledgeOpen_MissionsArgs = {
  filters?: InputMaybe<OpenMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type StipendPledgeStipend_PaymentsArgs = {
  filters?: InputMaybe<StipendPaymentFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type StipendPledgeEntity = {
  __typename?: 'StipendPledgeEntity';
  attributes?: Maybe<StipendPledge>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type StipendPledgeEntityResponse = {
  __typename?: 'StipendPledgeEntityResponse';
  data?: Maybe<StipendPledgeEntity>;
};

export type StipendPledgeEntityResponseCollection = {
  __typename?: 'StipendPledgeEntityResponseCollection';
  data: Array<StipendPledgeEntity>;
  meta: ResponseCollectionMeta;
};

export type StipendPledgeFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<StipendPledgeFiltersInput>>>;
  costShare?: InputMaybe<FloatFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  cycleSize?: InputMaybe<IntFilterInput>;
  decision?: InputMaybe<DecisionFiltersInput>;
  descrip?: InputMaybe<StringFilterInput>;
  end?: InputMaybe<DateTimeFilterInput>;
  entryCurrency?: InputMaybe<StringFilterInput>;
  entryRate?: InputMaybe<FloatFilterInput>;
  equityMultiplier?: InputMaybe<FloatFilterInput>;
  funder?: InputMaybe<UsersPermissionsUserFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  initiatedBy?: InputMaybe<StringFilterInput>;
  lastSettledAt?: InputMaybe<DateTimeFilterInput>;
  mashabetahalich?: InputMaybe<MashabetahalichFiltersInput>;
  matbea?: InputMaybe<MatbeaFiltersInput>;
  mesimabetahaliches?: InputMaybe<MesimabetahalichFiltersInput>;
  mode?: InputMaybe<StringFilterInput>;
  monthlyCap?: InputMaybe<FloatFilterInput>;
  not?: InputMaybe<StipendPledgeFiltersInput>;
  noticeCycles?: InputMaybe<IntFilterInput>;
  open_missions?: InputMaybe<OpenMissionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<StipendPledgeFiltersInput>>>;
  paidTotal?: InputMaybe<FloatFilterInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  proposedBy?: InputMaybe<UsersPermissionsUserFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  recipient?: InputMaybe<UsersPermissionsUserFiltersInput>;
  recourse?: InputMaybe<StringFilterInput>;
  revenueTrigger?: InputMaybe<FloatFilterInput>;
  scope?: InputMaybe<StringFilterInput>;
  start?: InputMaybe<DateTimeFilterInput>;
  status?: InputMaybe<StringFilterInput>;
  stipendRate?: InputMaybe<FloatFilterInput>;
  stipend_payments?: InputMaybe<StipendPaymentFiltersInput>;
  stipend_program?: InputMaybe<StipendProgramFiltersInput>;
  totalCap?: InputMaybe<FloatFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type StipendPledgeInput = {
  costShare?: InputMaybe<Scalars['Float']['input']>;
  cycleSize?: InputMaybe<Scalars['Int']['input']>;
  decision?: InputMaybe<Scalars['ID']['input']>;
  descrip?: InputMaybe<Scalars['String']['input']>;
  end?: InputMaybe<Scalars['DateTime']['input']>;
  entryCurrency?: InputMaybe<Scalars['String']['input']>;
  entryRate?: InputMaybe<Scalars['Float']['input']>;
  equityMultiplier?: InputMaybe<Scalars['Float']['input']>;
  funder?: InputMaybe<Scalars['ID']['input']>;
  initiatedBy?: InputMaybe<Enum_Stipendpledge_Initiatedby>;
  lastSettledAt?: InputMaybe<Scalars['DateTime']['input']>;
  mashabetahalich?: InputMaybe<Scalars['ID']['input']>;
  matbea?: InputMaybe<Scalars['ID']['input']>;
  mesimabetahaliches?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  mode?: InputMaybe<Enum_Stipendpledge_Mode>;
  monthlyCap?: InputMaybe<Scalars['Float']['input']>;
  noticeCycles?: InputMaybe<Scalars['Int']['input']>;
  open_missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  paidTotal?: InputMaybe<Scalars['Float']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  proposedBy?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  recipient?: InputMaybe<Scalars['ID']['input']>;
  recourse?: InputMaybe<Enum_Stipendpledge_Recourse>;
  revenueTrigger?: InputMaybe<Scalars['Float']['input']>;
  scope?: InputMaybe<Enum_Stipendpledge_Scope>;
  start?: InputMaybe<Scalars['DateTime']['input']>;
  status?: InputMaybe<Enum_Stipendpledge_Status>;
  stipendRate?: InputMaybe<Scalars['Float']['input']>;
  stipend_payments?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  stipend_program?: InputMaybe<Scalars['ID']['input']>;
  totalCap?: InputMaybe<Scalars['Float']['input']>;
};

export type StipendPledgeRelationResponseCollection = {
  __typename?: 'StipendPledgeRelationResponseCollection';
  data: Array<StipendPledgeEntity>;
};

export type StipendProgram = {
  __typename?: 'StipendProgram';
  costShare?: Maybe<Scalars['Float']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  decision?: Maybe<DecisionEntityResponse>;
  descrip?: Maybe<Scalars['String']['output']>;
  end?: Maybe<Scalars['DateTime']['output']>;
  entryCurrency?: Maybe<Scalars['String']['output']>;
  entryRate?: Maybe<Scalars['Float']['output']>;
  equityMultiplier?: Maybe<Scalars['Float']['output']>;
  funder?: Maybe<UsersPermissionsUserEntityResponse>;
  matbea?: Maybe<MatbeaEntityResponse>;
  mode?: Maybe<Enum_Stipendprogram_Mode>;
  monthlyCap?: Maybe<Scalars['Float']['output']>;
  name?: Maybe<Scalars['String']['output']>;
  open_mashaabims?: Maybe<OpenMashaabimRelationResponseCollection>;
  project?: Maybe<ProjectEntityResponse>;
  proposedBy?: Maybe<UsersPermissionsUserEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  revenueTrigger?: Maybe<Scalars['Float']['output']>;
  scope?: Maybe<Enum_Stipendprogram_Scope>;
  seekingFunder?: Maybe<Scalars['Boolean']['output']>;
  spent?: Maybe<Scalars['Float']['output']>;
  start?: Maybe<Scalars['DateTime']['output']>;
  status?: Maybe<Enum_Stipendprogram_Status>;
  stipendRate?: Maybe<Scalars['Float']['output']>;
  stipend_payments?: Maybe<StipendPaymentRelationResponseCollection>;
  stipend_pledges?: Maybe<StipendPledgeRelationResponseCollection>;
  totalCap?: Maybe<Scalars['Float']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};


export type StipendProgramOpen_MashaabimsArgs = {
  filters?: InputMaybe<OpenMashaabimFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type StipendProgramStipend_PaymentsArgs = {
  filters?: InputMaybe<StipendPaymentFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type StipendProgramStipend_PledgesArgs = {
  filters?: InputMaybe<StipendPledgeFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type StipendProgramEntity = {
  __typename?: 'StipendProgramEntity';
  attributes?: Maybe<StipendProgram>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type StipendProgramEntityResponse = {
  __typename?: 'StipendProgramEntityResponse';
  data?: Maybe<StipendProgramEntity>;
};

export type StipendProgramEntityResponseCollection = {
  __typename?: 'StipendProgramEntityResponseCollection';
  data: Array<StipendProgramEntity>;
  meta: ResponseCollectionMeta;
};

export type StipendProgramFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<StipendProgramFiltersInput>>>;
  costShare?: InputMaybe<FloatFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  decision?: InputMaybe<DecisionFiltersInput>;
  descrip?: InputMaybe<StringFilterInput>;
  end?: InputMaybe<DateTimeFilterInput>;
  entryCurrency?: InputMaybe<StringFilterInput>;
  entryRate?: InputMaybe<FloatFilterInput>;
  equityMultiplier?: InputMaybe<FloatFilterInput>;
  funder?: InputMaybe<UsersPermissionsUserFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  matbea?: InputMaybe<MatbeaFiltersInput>;
  mode?: InputMaybe<StringFilterInput>;
  monthlyCap?: InputMaybe<FloatFilterInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<StipendProgramFiltersInput>;
  open_mashaabims?: InputMaybe<OpenMashaabimFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<StipendProgramFiltersInput>>>;
  project?: InputMaybe<ProjectFiltersInput>;
  proposedBy?: InputMaybe<UsersPermissionsUserFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  revenueTrigger?: InputMaybe<FloatFilterInput>;
  scope?: InputMaybe<StringFilterInput>;
  seekingFunder?: InputMaybe<BooleanFilterInput>;
  spent?: InputMaybe<FloatFilterInput>;
  start?: InputMaybe<DateTimeFilterInput>;
  status?: InputMaybe<StringFilterInput>;
  stipendRate?: InputMaybe<FloatFilterInput>;
  stipend_payments?: InputMaybe<StipendPaymentFiltersInput>;
  stipend_pledges?: InputMaybe<StipendPledgeFiltersInput>;
  totalCap?: InputMaybe<FloatFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type StipendProgramInput = {
  costShare?: InputMaybe<Scalars['Float']['input']>;
  decision?: InputMaybe<Scalars['ID']['input']>;
  descrip?: InputMaybe<Scalars['String']['input']>;
  end?: InputMaybe<Scalars['DateTime']['input']>;
  entryCurrency?: InputMaybe<Scalars['String']['input']>;
  entryRate?: InputMaybe<Scalars['Float']['input']>;
  equityMultiplier?: InputMaybe<Scalars['Float']['input']>;
  funder?: InputMaybe<Scalars['ID']['input']>;
  matbea?: InputMaybe<Scalars['ID']['input']>;
  mode?: InputMaybe<Enum_Stipendprogram_Mode>;
  monthlyCap?: InputMaybe<Scalars['Float']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  open_mashaabims?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  project?: InputMaybe<Scalars['ID']['input']>;
  proposedBy?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  revenueTrigger?: InputMaybe<Scalars['Float']['input']>;
  scope?: InputMaybe<Enum_Stipendprogram_Scope>;
  seekingFunder?: InputMaybe<Scalars['Boolean']['input']>;
  spent?: InputMaybe<Scalars['Float']['input']>;
  start?: InputMaybe<Scalars['DateTime']['input']>;
  status?: InputMaybe<Enum_Stipendprogram_Status>;
  stipendRate?: InputMaybe<Scalars['Float']['input']>;
  stipend_payments?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  stipend_pledges?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  totalCap?: InputMaybe<Scalars['Float']['input']>;
};

export type StipendProgramRelationResponseCollection = {
  __typename?: 'StipendProgramRelationResponseCollection';
  data: Array<StipendProgramEntity>;
};

export type StringFilterInput = {
  and?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
  between?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
  contains?: InputMaybe<Scalars['String']['input']>;
  containsi?: InputMaybe<Scalars['String']['input']>;
  endsWith?: InputMaybe<Scalars['String']['input']>;
  eq?: InputMaybe<Scalars['String']['input']>;
  eqi?: InputMaybe<Scalars['String']['input']>;
  gt?: InputMaybe<Scalars['String']['input']>;
  gte?: InputMaybe<Scalars['String']['input']>;
  in?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
  lt?: InputMaybe<Scalars['String']['input']>;
  lte?: InputMaybe<Scalars['String']['input']>;
  ne?: InputMaybe<Scalars['String']['input']>;
  nei?: InputMaybe<Scalars['String']['input']>;
  not?: InputMaybe<StringFilterInput>;
  notContains?: InputMaybe<Scalars['String']['input']>;
  notContainsi?: InputMaybe<Scalars['String']['input']>;
  notIn?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
  notNull?: InputMaybe<Scalars['Boolean']['input']>;
  null?: InputMaybe<Scalars['Boolean']['input']>;
  or?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
  startsWith?: InputMaybe<Scalars['String']['input']>;
};

export type Tafkidim = {
  __typename?: 'Tafkidim';
  acts?: Maybe<ActRelationResponseCollection>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  descrip?: Maybe<Scalars['String']['output']>;
  finnished_missions?: Maybe<FinnishedMissionRelationResponseCollection>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<TafkidimRelationResponseCollection>;
  mesimabetahaliches?: Maybe<MesimabetahalichRelationResponseCollection>;
  missions?: Maybe<MissionRelationResponseCollection>;
  negopendmissions?: Maybe<NegopendmissionRelationResponseCollection>;
  open_missions?: Maybe<OpenMissionRelationResponseCollection>;
  pendms?: Maybe<PendmRelationResponseCollection>;
  projects?: Maybe<ProjectRelationResponseCollection>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  roleDescription: Scalars['String']['output'];
  skills?: Maybe<SkillRelationResponseCollection>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_users?: Maybe<UsersPermissionsUserRelationResponseCollection>;
};


export type TafkidimActsArgs = {
  filters?: InputMaybe<ActFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type TafkidimFinnished_MissionsArgs = {
  filters?: InputMaybe<FinnishedMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type TafkidimLocalizationsArgs = {
  filters?: InputMaybe<TafkidimFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type TafkidimMesimabetahalichesArgs = {
  filters?: InputMaybe<MesimabetahalichFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type TafkidimMissionsArgs = {
  filters?: InputMaybe<MissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type TafkidimNegopendmissionsArgs = {
  filters?: InputMaybe<NegopendmissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type TafkidimOpen_MissionsArgs = {
  filters?: InputMaybe<OpenMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type TafkidimPendmsArgs = {
  filters?: InputMaybe<PendmFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type TafkidimProjectsArgs = {
  filters?: InputMaybe<ProjectFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type TafkidimSkillsArgs = {
  filters?: InputMaybe<SkillFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type TafkidimUsers_Permissions_UsersArgs = {
  filters?: InputMaybe<UsersPermissionsUserFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type TafkidimEntity = {
  __typename?: 'TafkidimEntity';
  attributes?: Maybe<Tafkidim>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type TafkidimEntityResponse = {
  __typename?: 'TafkidimEntityResponse';
  data?: Maybe<TafkidimEntity>;
};

export type TafkidimEntityResponseCollection = {
  __typename?: 'TafkidimEntityResponseCollection';
  data: Array<TafkidimEntity>;
  meta: ResponseCollectionMeta;
};

export type TafkidimFiltersInput = {
  acts?: InputMaybe<ActFiltersInput>;
  and?: InputMaybe<Array<InputMaybe<TafkidimFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  descrip?: InputMaybe<StringFilterInput>;
  finnished_missions?: InputMaybe<FinnishedMissionFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<TafkidimFiltersInput>;
  mesimabetahaliches?: InputMaybe<MesimabetahalichFiltersInput>;
  missions?: InputMaybe<MissionFiltersInput>;
  negopendmissions?: InputMaybe<NegopendmissionFiltersInput>;
  not?: InputMaybe<TafkidimFiltersInput>;
  open_missions?: InputMaybe<OpenMissionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<TafkidimFiltersInput>>>;
  pendms?: InputMaybe<PendmFiltersInput>;
  projects?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  roleDescription?: InputMaybe<StringFilterInput>;
  skills?: InputMaybe<SkillFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_users?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type TafkidimInput = {
  acts?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  descrip?: InputMaybe<Scalars['String']['input']>;
  finnished_missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  mesimabetahaliches?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  negopendmissions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  open_missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pendms?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  projects?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  roleDescription?: InputMaybe<Scalars['String']['input']>;
  skills?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  users_permissions_users?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type TafkidimRelationResponseCollection = {
  __typename?: 'TafkidimRelationResponseCollection';
  data: Array<TafkidimEntity>;
};

export type TextTranslation = {
  __typename?: 'TextTranslation';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  engine?: Maybe<Enum_Texttranslation_Engine>;
  firstSeenOn?: Maybe<Scalars['String']['output']>;
  hash: Scalars['String']['output'];
  hits?: Maybe<Scalars['Int']['output']>;
  key: Scalars['String']['output'];
  mode?: Maybe<Enum_Texttranslation_Mode>;
  model?: Maybe<Scalars['String']['output']>;
  quality?: Maybe<Enum_Texttranslation_Quality>;
  source?: Maybe<Scalars['String']['output']>;
  srcLang: Enum_Texttranslation_Srclang;
  text?: Maybe<Scalars['String']['output']>;
  tgtLang: Enum_Texttranslation_Tgtlang;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type TextTranslationEntity = {
  __typename?: 'TextTranslationEntity';
  attributes?: Maybe<TextTranslation>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type TextTranslationEntityResponse = {
  __typename?: 'TextTranslationEntityResponse';
  data?: Maybe<TextTranslationEntity>;
};

export type TextTranslationEntityResponseCollection = {
  __typename?: 'TextTranslationEntityResponseCollection';
  data: Array<TextTranslationEntity>;
  meta: ResponseCollectionMeta;
};

export type TextTranslationFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<TextTranslationFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  engine?: InputMaybe<StringFilterInput>;
  firstSeenOn?: InputMaybe<StringFilterInput>;
  hash?: InputMaybe<StringFilterInput>;
  hits?: InputMaybe<IntFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  key?: InputMaybe<StringFilterInput>;
  mode?: InputMaybe<StringFilterInput>;
  model?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<TextTranslationFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<TextTranslationFiltersInput>>>;
  quality?: InputMaybe<StringFilterInput>;
  source?: InputMaybe<StringFilterInput>;
  srcLang?: InputMaybe<StringFilterInput>;
  text?: InputMaybe<StringFilterInput>;
  tgtLang?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type TextTranslationInput = {
  engine?: InputMaybe<Enum_Texttranslation_Engine>;
  firstSeenOn?: InputMaybe<Scalars['String']['input']>;
  hash?: InputMaybe<Scalars['String']['input']>;
  hits?: InputMaybe<Scalars['Int']['input']>;
  key?: InputMaybe<Scalars['String']['input']>;
  mode?: InputMaybe<Enum_Texttranslation_Mode>;
  model?: InputMaybe<Scalars['String']['input']>;
  quality?: InputMaybe<Enum_Texttranslation_Quality>;
  source?: InputMaybe<Scalars['String']['input']>;
  srcLang?: InputMaybe<Enum_Texttranslation_Srclang>;
  text?: InputMaybe<Scalars['String']['input']>;
  tgtLang?: InputMaybe<Enum_Texttranslation_Tgtlang>;
};

export type Tikunolam = {
  __typename?: 'Tikunolam';
  amort?: Maybe<Scalars['String']['output']>;
  amortf?: Maybe<Scalars['String']['output']>;
  amorth?: Maybe<Scalars['String']['output']>;
  amorts?: Maybe<Scalars['String']['output']>;
  amortt?: Maybe<Scalars['String']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  email?: Maybe<Scalars['String']['output']>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<TikunolamRelationResponseCollection>;
  more?: Maybe<Scalars['String']['output']>;
  name?: Maybe<Scalars['String']['output']>;
  notes?: Maybe<Scalars['String']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};


export type TikunolamLocalizationsArgs = {
  filters?: InputMaybe<TikunolamFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type TikunolamEntity = {
  __typename?: 'TikunolamEntity';
  attributes?: Maybe<Tikunolam>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type TikunolamEntityResponse = {
  __typename?: 'TikunolamEntityResponse';
  data?: Maybe<TikunolamEntity>;
};

export type TikunolamEntityResponseCollection = {
  __typename?: 'TikunolamEntityResponseCollection';
  data: Array<TikunolamEntity>;
  meta: ResponseCollectionMeta;
};

export type TikunolamFiltersInput = {
  amort?: InputMaybe<StringFilterInput>;
  amortf?: InputMaybe<StringFilterInput>;
  amorth?: InputMaybe<StringFilterInput>;
  amorts?: InputMaybe<StringFilterInput>;
  amortt?: InputMaybe<StringFilterInput>;
  and?: InputMaybe<Array<InputMaybe<TikunolamFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  email?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<TikunolamFiltersInput>;
  more?: InputMaybe<StringFilterInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<TikunolamFiltersInput>;
  notes?: InputMaybe<StringFilterInput>;
  or?: InputMaybe<Array<InputMaybe<TikunolamFiltersInput>>>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type TikunolamInput = {
  amort?: InputMaybe<Scalars['String']['input']>;
  amortf?: InputMaybe<Scalars['String']['input']>;
  amorth?: InputMaybe<Scalars['String']['input']>;
  amorts?: InputMaybe<Scalars['String']['input']>;
  amortt?: InputMaybe<Scalars['String']['input']>;
  email?: InputMaybe<Scalars['String']['input']>;
  more?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  notes?: InputMaybe<Scalars['String']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
};

export type TikunolamRelationResponseCollection = {
  __typename?: 'TikunolamRelationResponseCollection';
  data: Array<TikunolamEntity>;
};

export type Timegrama = {
  __typename?: 'Timegrama';
  act?: Maybe<ActEntityResponse>;
  actt?: Maybe<ActtEntityResponse>;
  ask?: Maybe<AskEntityResponse>;
  askm?: Maybe<AskmEntityResponse>;
  askwant?: Maybe<AskwantEntityResponse>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  date?: Maybe<Scalars['DateTime']['output']>;
  decision?: Maybe<DecisionEntityResponse>;
  done?: Maybe<Scalars['Boolean']['output']>;
  finiapruval?: Maybe<FiniapruvalEntityResponse>;
  haluka?: Maybe<HalukaEntityResponse>;
  maap?: Maybe<MaapEntityResponse>;
  mashabetahalich?: Maybe<MashabetahalichEntityResponse>;
  matanot?: Maybe<MatanotEntityResponse>;
  matanotpend?: Maybe<MatanotpendEntityResponse>;
  mesimabetahalich?: Maybe<MesimabetahalichEntityResponse>;
  open_mashaabim?: Maybe<OpenMashaabimEntityResponse>;
  open_mission?: Maybe<OpenMissionEntityResponse>;
  pendm?: Maybe<PendmEntityResponse>;
  pmash?: Maybe<PmashEntityResponse>;
  ratson_proposal?: Maybe<RatsonProposalEntityResponse>;
  roster_period?: Maybe<RosterPeriodEntityResponse>;
  sheirutpend?: Maybe<SheirutpendEntityResponse>;
  stipend_payment?: Maybe<StipendPaymentEntityResponse>;
  timer?: Maybe<TimerEntityResponse>;
  tosplit?: Maybe<TosplitEntityResponse>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  whatami?: Maybe<Scalars['String']['output']>;
};

export type TimegramaEntity = {
  __typename?: 'TimegramaEntity';
  attributes?: Maybe<Timegrama>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type TimegramaEntityResponse = {
  __typename?: 'TimegramaEntityResponse';
  data?: Maybe<TimegramaEntity>;
};

export type TimegramaEntityResponseCollection = {
  __typename?: 'TimegramaEntityResponseCollection';
  data: Array<TimegramaEntity>;
  meta: ResponseCollectionMeta;
};

export type TimegramaFiltersInput = {
  act?: InputMaybe<ActFiltersInput>;
  actt?: InputMaybe<ActtFiltersInput>;
  and?: InputMaybe<Array<InputMaybe<TimegramaFiltersInput>>>;
  ask?: InputMaybe<AskFiltersInput>;
  askm?: InputMaybe<AskmFiltersInput>;
  askwant?: InputMaybe<AskwantFiltersInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  date?: InputMaybe<DateTimeFilterInput>;
  decision?: InputMaybe<DecisionFiltersInput>;
  done?: InputMaybe<BooleanFilterInput>;
  finiapruval?: InputMaybe<FiniapruvalFiltersInput>;
  haluka?: InputMaybe<HalukaFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  maap?: InputMaybe<MaapFiltersInput>;
  mashabetahalich?: InputMaybe<MashabetahalichFiltersInput>;
  matanot?: InputMaybe<MatanotFiltersInput>;
  matanotpend?: InputMaybe<MatanotpendFiltersInput>;
  mesimabetahalich?: InputMaybe<MesimabetahalichFiltersInput>;
  not?: InputMaybe<TimegramaFiltersInput>;
  open_mashaabim?: InputMaybe<OpenMashaabimFiltersInput>;
  open_mission?: InputMaybe<OpenMissionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<TimegramaFiltersInput>>>;
  pendm?: InputMaybe<PendmFiltersInput>;
  pmash?: InputMaybe<PmashFiltersInput>;
  ratson_proposal?: InputMaybe<RatsonProposalFiltersInput>;
  roster_period?: InputMaybe<RosterPeriodFiltersInput>;
  sheirutpend?: InputMaybe<SheirutpendFiltersInput>;
  stipend_payment?: InputMaybe<StipendPaymentFiltersInput>;
  timer?: InputMaybe<TimerFiltersInput>;
  tosplit?: InputMaybe<TosplitFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  whatami?: InputMaybe<StringFilterInput>;
};

export type TimegramaInput = {
  act?: InputMaybe<Scalars['ID']['input']>;
  actt?: InputMaybe<Scalars['ID']['input']>;
  ask?: InputMaybe<Scalars['ID']['input']>;
  askm?: InputMaybe<Scalars['ID']['input']>;
  askwant?: InputMaybe<Scalars['ID']['input']>;
  date?: InputMaybe<Scalars['DateTime']['input']>;
  decision?: InputMaybe<Scalars['ID']['input']>;
  done?: InputMaybe<Scalars['Boolean']['input']>;
  finiapruval?: InputMaybe<Scalars['ID']['input']>;
  haluka?: InputMaybe<Scalars['ID']['input']>;
  maap?: InputMaybe<Scalars['ID']['input']>;
  mashabetahalich?: InputMaybe<Scalars['ID']['input']>;
  matanot?: InputMaybe<Scalars['ID']['input']>;
  matanotpend?: InputMaybe<Scalars['ID']['input']>;
  mesimabetahalich?: InputMaybe<Scalars['ID']['input']>;
  open_mashaabim?: InputMaybe<Scalars['ID']['input']>;
  open_mission?: InputMaybe<Scalars['ID']['input']>;
  pendm?: InputMaybe<Scalars['ID']['input']>;
  pmash?: InputMaybe<Scalars['ID']['input']>;
  ratson_proposal?: InputMaybe<Scalars['ID']['input']>;
  roster_period?: InputMaybe<Scalars['ID']['input']>;
  sheirutpend?: InputMaybe<Scalars['ID']['input']>;
  stipend_payment?: InputMaybe<Scalars['ID']['input']>;
  timer?: InputMaybe<Scalars['ID']['input']>;
  tosplit?: InputMaybe<Scalars['ID']['input']>;
  whatami?: InputMaybe<Scalars['String']['input']>;
};

export type TimegramaRelationResponseCollection = {
  __typename?: 'TimegramaRelationResponseCollection';
  data: Array<TimegramaEntity>;
};

export type Timer = {
  __typename?: 'Timer';
  activeMesimabetahalich?: Maybe<MesimabetahalichEntityResponse>;
  acts?: Maybe<ActRelationResponseCollection>;
  appruved?: Maybe<Scalars['Boolean']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  finiapruvals?: Maybe<FiniapruvalRelationResponseCollection>;
  finnish?: Maybe<Scalars['DateTime']['output']>;
  forApruve?: Maybe<Scalars['Boolean']['output']>;
  isActive?: Maybe<Scalars['Boolean']['output']>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<TimerRelationResponseCollection>;
  mashabetahalich?: Maybe<MashabetahalichEntityResponse>;
  mesimabetahalich?: Maybe<MesimabetahalichEntityResponse>;
  project?: Maybe<ProjectEntityResponse>;
  rate?: Maybe<Scalars['Float']['output']>;
  saveFiles?: Maybe<UploadFileRelationResponseCollection>;
  saveLinks?: Maybe<Scalars['String']['output']>;
  saveText?: Maybe<Scalars['String']['output']>;
  saved?: Maybe<Scalars['Boolean']['output']>;
  start?: Maybe<Scalars['DateTime']['output']>;
  timegrama?: Maybe<TimegramaEntityResponse>;
  timers?: Maybe<Array<Maybe<ComponentNewTimes>>>;
  totalHours?: Maybe<Scalars['Float']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
  votes?: Maybe<VoteRelationResponseCollection>;
};


export type TimerActsArgs = {
  filters?: InputMaybe<ActFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type TimerFiniapruvalsArgs = {
  filters?: InputMaybe<FiniapruvalFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type TimerLocalizationsArgs = {
  filters?: InputMaybe<TimerFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type TimerSaveFilesArgs = {
  filters?: InputMaybe<UploadFileFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type TimerTimersArgs = {
  filters?: InputMaybe<ComponentNewTimesFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type TimerVotesArgs = {
  filters?: InputMaybe<VoteFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type TimerEntity = {
  __typename?: 'TimerEntity';
  attributes?: Maybe<Timer>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type TimerEntityResponse = {
  __typename?: 'TimerEntityResponse';
  data?: Maybe<TimerEntity>;
};

export type TimerEntityResponseCollection = {
  __typename?: 'TimerEntityResponseCollection';
  data: Array<TimerEntity>;
  meta: ResponseCollectionMeta;
};

export type TimerFiltersInput = {
  activeMesimabetahalich?: InputMaybe<MesimabetahalichFiltersInput>;
  acts?: InputMaybe<ActFiltersInput>;
  and?: InputMaybe<Array<InputMaybe<TimerFiltersInput>>>;
  appruved?: InputMaybe<BooleanFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  finiapruvals?: InputMaybe<FiniapruvalFiltersInput>;
  finnish?: InputMaybe<DateTimeFilterInput>;
  forApruve?: InputMaybe<BooleanFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  isActive?: InputMaybe<BooleanFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<TimerFiltersInput>;
  mashabetahalich?: InputMaybe<MashabetahalichFiltersInput>;
  mesimabetahalich?: InputMaybe<MesimabetahalichFiltersInput>;
  not?: InputMaybe<TimerFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<TimerFiltersInput>>>;
  project?: InputMaybe<ProjectFiltersInput>;
  rate?: InputMaybe<FloatFilterInput>;
  saveLinks?: InputMaybe<StringFilterInput>;
  saveText?: InputMaybe<StringFilterInput>;
  saved?: InputMaybe<BooleanFilterInput>;
  start?: InputMaybe<DateTimeFilterInput>;
  timegrama?: InputMaybe<TimegramaFiltersInput>;
  timers?: InputMaybe<ComponentNewTimesFiltersInput>;
  totalHours?: InputMaybe<FloatFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
  votes?: InputMaybe<VoteFiltersInput>;
};

export type TimerInput = {
  activeMesimabetahalich?: InputMaybe<Scalars['ID']['input']>;
  acts?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  appruved?: InputMaybe<Scalars['Boolean']['input']>;
  finiapruvals?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  finnish?: InputMaybe<Scalars['DateTime']['input']>;
  forApruve?: InputMaybe<Scalars['Boolean']['input']>;
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  mashabetahalich?: InputMaybe<Scalars['ID']['input']>;
  mesimabetahalich?: InputMaybe<Scalars['ID']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  rate?: InputMaybe<Scalars['Float']['input']>;
  saveFiles?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  saveLinks?: InputMaybe<Scalars['String']['input']>;
  saveText?: InputMaybe<Scalars['String']['input']>;
  saved?: InputMaybe<Scalars['Boolean']['input']>;
  start?: InputMaybe<Scalars['DateTime']['input']>;
  timegrama?: InputMaybe<Scalars['ID']['input']>;
  timers?: InputMaybe<Array<InputMaybe<ComponentNewTimesInput>>>;
  totalHours?: InputMaybe<Scalars['Float']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
  votes?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type TimerRelationResponseCollection = {
  __typename?: 'TimerRelationResponseCollection';
  data: Array<TimerEntity>;
};

export type Tosplit = {
  __typename?: 'Tosplit';
  closesAt?: Maybe<Scalars['DateTime']['output']>;
  cover?: Maybe<Scalars['JSON']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  finished?: Maybe<Scalars['Boolean']['output']>;
  halukas?: Maybe<HalukaRelationResponseCollection>;
  hervachti?: Maybe<Array<Maybe<ComponentProjectsHervachti>>>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<TosplitRelationResponseCollection>;
  name?: Maybe<Scalars['String']['output']>;
  planState?: Maybe<Enum_Tosplit_Planstate>;
  prectentage?: Maybe<Scalars['Float']['output']>;
  project?: Maybe<ProjectEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  ratson_proposal?: Maybe<RatsonProposalEntityResponse>;
  sales?: Maybe<SaleRelationResponseCollection>;
  sheiruts?: Maybe<SheirutRelationResponseCollection>;
  siteShareHalukas?: Maybe<HalukaRelationResponseCollection>;
  site_share_contributions?: Maybe<SiteShareContributionRelationResponseCollection>;
  split_origin?: Maybe<Enum_Tosplit_Split_Origin>;
  timegrama?: Maybe<TimegramaEntityResponse>;
  trigger?: Maybe<Enum_Tosplit_Trigger>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  vots?: Maybe<Array<Maybe<ComponentProjectsVots>>>;
  whynow?: Maybe<Scalars['String']['output']>;
};


export type TosplitHalukasArgs = {
  filters?: InputMaybe<HalukaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type TosplitHervachtiArgs = {
  filters?: InputMaybe<ComponentProjectsHervachtiFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type TosplitLocalizationsArgs = {
  filters?: InputMaybe<TosplitFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type TosplitSalesArgs = {
  filters?: InputMaybe<SaleFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type TosplitSheirutsArgs = {
  filters?: InputMaybe<SheirutFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type TosplitSiteShareHalukasArgs = {
  filters?: InputMaybe<HalukaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type TosplitSite_Share_ContributionsArgs = {
  filters?: InputMaybe<SiteShareContributionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type TosplitVotsArgs = {
  filters?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type TosplitEntity = {
  __typename?: 'TosplitEntity';
  attributes?: Maybe<Tosplit>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type TosplitEntityResponse = {
  __typename?: 'TosplitEntityResponse';
  data?: Maybe<TosplitEntity>;
};

export type TosplitEntityResponseCollection = {
  __typename?: 'TosplitEntityResponseCollection';
  data: Array<TosplitEntity>;
  meta: ResponseCollectionMeta;
};

export type TosplitFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<TosplitFiltersInput>>>;
  closesAt?: InputMaybe<DateTimeFilterInput>;
  cover?: InputMaybe<JsonFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  finished?: InputMaybe<BooleanFilterInput>;
  halukas?: InputMaybe<HalukaFiltersInput>;
  hervachti?: InputMaybe<ComponentProjectsHervachtiFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<TosplitFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<TosplitFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<TosplitFiltersInput>>>;
  planState?: InputMaybe<StringFilterInput>;
  prectentage?: InputMaybe<FloatFilterInput>;
  project?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  ratson_proposal?: InputMaybe<RatsonProposalFiltersInput>;
  sales?: InputMaybe<SaleFiltersInput>;
  sheiruts?: InputMaybe<SheirutFiltersInput>;
  siteShareHalukas?: InputMaybe<HalukaFiltersInput>;
  site_share_contributions?: InputMaybe<SiteShareContributionFiltersInput>;
  split_origin?: InputMaybe<StringFilterInput>;
  timegrama?: InputMaybe<TimegramaFiltersInput>;
  trigger?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  vots?: InputMaybe<ComponentProjectsVotsFiltersInput>;
  whynow?: InputMaybe<StringFilterInput>;
};

export type TosplitInput = {
  closesAt?: InputMaybe<Scalars['DateTime']['input']>;
  cover?: InputMaybe<Scalars['JSON']['input']>;
  finished?: InputMaybe<Scalars['Boolean']['input']>;
  halukas?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  hervachti?: InputMaybe<Array<InputMaybe<ComponentProjectsHervachtiInput>>>;
  name?: InputMaybe<Scalars['String']['input']>;
  planState?: InputMaybe<Enum_Tosplit_Planstate>;
  prectentage?: InputMaybe<Scalars['Float']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  ratson_proposal?: InputMaybe<Scalars['ID']['input']>;
  sales?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sheiruts?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  siteShareHalukas?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  site_share_contributions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  split_origin?: InputMaybe<Enum_Tosplit_Split_Origin>;
  timegrama?: InputMaybe<Scalars['ID']['input']>;
  trigger?: InputMaybe<Enum_Tosplit_Trigger>;
  vots?: InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>;
  whynow?: InputMaybe<Scalars['String']['input']>;
};

export type TosplitRelationResponseCollection = {
  __typename?: 'TosplitRelationResponseCollection';
  data: Array<TosplitEntity>;
};

export type Translate = {
  __typename?: 'Translate';
  amort?: Maybe<Scalars['String']['output']>;
  amortf?: Maybe<Scalars['String']['output']>;
  amorth?: Maybe<Scalars['String']['output']>;
  amorts?: Maybe<Scalars['String']['output']>;
  amortt?: Maybe<Scalars['String']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  email?: Maybe<Scalars['String']['output']>;
  from?: Maybe<Scalars['String']['output']>;
  lang?: Maybe<Scalars['String']['output']>;
  name?: Maybe<Scalars['String']['output']>;
  notes?: Maybe<Scalars['String']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type TranslateEntity = {
  __typename?: 'TranslateEntity';
  attributes?: Maybe<Translate>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type TranslateEntityResponse = {
  __typename?: 'TranslateEntityResponse';
  data?: Maybe<TranslateEntity>;
};

export type TranslateEntityResponseCollection = {
  __typename?: 'TranslateEntityResponseCollection';
  data: Array<TranslateEntity>;
  meta: ResponseCollectionMeta;
};

export type TranslateFiltersInput = {
  amort?: InputMaybe<StringFilterInput>;
  amortf?: InputMaybe<StringFilterInput>;
  amorth?: InputMaybe<StringFilterInput>;
  amorts?: InputMaybe<StringFilterInput>;
  amortt?: InputMaybe<StringFilterInput>;
  and?: InputMaybe<Array<InputMaybe<TranslateFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  email?: InputMaybe<StringFilterInput>;
  from?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  lang?: InputMaybe<StringFilterInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<TranslateFiltersInput>;
  notes?: InputMaybe<StringFilterInput>;
  or?: InputMaybe<Array<InputMaybe<TranslateFiltersInput>>>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type TranslateInput = {
  amort?: InputMaybe<Scalars['String']['input']>;
  amortf?: InputMaybe<Scalars['String']['input']>;
  amorth?: InputMaybe<Scalars['String']['input']>;
  amorts?: InputMaybe<Scalars['String']['input']>;
  amortt?: InputMaybe<Scalars['String']['input']>;
  email?: InputMaybe<Scalars['String']['input']>;
  from?: InputMaybe<Scalars['String']['input']>;
  lang?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  notes?: InputMaybe<Scalars['String']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
};

export type UploadFile = {
  __typename?: 'UploadFile';
  alternativeText?: Maybe<Scalars['String']['output']>;
  caption?: Maybe<Scalars['String']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  ext?: Maybe<Scalars['String']['output']>;
  formats?: Maybe<Scalars['JSON']['output']>;
  hash: Scalars['String']['output'];
  height?: Maybe<Scalars['Int']['output']>;
  mime: Scalars['String']['output'];
  name: Scalars['String']['output'];
  previewUrl?: Maybe<Scalars['String']['output']>;
  provider: Scalars['String']['output'];
  provider_metadata?: Maybe<Scalars['JSON']['output']>;
  related?: Maybe<Array<Maybe<GenericMorph>>>;
  size: Scalars['Float']['output'];
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  url: Scalars['String']['output'];
  width?: Maybe<Scalars['Int']['output']>;
};

export type UploadFileEntity = {
  __typename?: 'UploadFileEntity';
  attributes?: Maybe<UploadFile>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type UploadFileEntityResponse = {
  __typename?: 'UploadFileEntityResponse';
  data?: Maybe<UploadFileEntity>;
};

export type UploadFileEntityResponseCollection = {
  __typename?: 'UploadFileEntityResponseCollection';
  data: Array<UploadFileEntity>;
  meta: ResponseCollectionMeta;
};

export type UploadFileFiltersInput = {
  alternativeText?: InputMaybe<StringFilterInput>;
  and?: InputMaybe<Array<InputMaybe<UploadFileFiltersInput>>>;
  caption?: InputMaybe<StringFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  ext?: InputMaybe<StringFilterInput>;
  folder?: InputMaybe<UploadFolderFiltersInput>;
  folderPath?: InputMaybe<StringFilterInput>;
  formats?: InputMaybe<JsonFilterInput>;
  hash?: InputMaybe<StringFilterInput>;
  height?: InputMaybe<IntFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  mime?: InputMaybe<StringFilterInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<UploadFileFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<UploadFileFiltersInput>>>;
  previewUrl?: InputMaybe<StringFilterInput>;
  provider?: InputMaybe<StringFilterInput>;
  provider_metadata?: InputMaybe<JsonFilterInput>;
  size?: InputMaybe<FloatFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  url?: InputMaybe<StringFilterInput>;
  width?: InputMaybe<IntFilterInput>;
};

export type UploadFileInput = {
  alternativeText?: InputMaybe<Scalars['String']['input']>;
  caption?: InputMaybe<Scalars['String']['input']>;
  ext?: InputMaybe<Scalars['String']['input']>;
  folder?: InputMaybe<Scalars['ID']['input']>;
  folderPath?: InputMaybe<Scalars['String']['input']>;
  formats?: InputMaybe<Scalars['JSON']['input']>;
  hash?: InputMaybe<Scalars['String']['input']>;
  height?: InputMaybe<Scalars['Int']['input']>;
  mime?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  previewUrl?: InputMaybe<Scalars['String']['input']>;
  provider?: InputMaybe<Scalars['String']['input']>;
  provider_metadata?: InputMaybe<Scalars['JSON']['input']>;
  size?: InputMaybe<Scalars['Float']['input']>;
  url?: InputMaybe<Scalars['String']['input']>;
  width?: InputMaybe<Scalars['Int']['input']>;
};

export type UploadFileRelationResponseCollection = {
  __typename?: 'UploadFileRelationResponseCollection';
  data: Array<UploadFileEntity>;
};

export type UploadFolder = {
  __typename?: 'UploadFolder';
  children?: Maybe<UploadFolderRelationResponseCollection>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  files?: Maybe<UploadFileRelationResponseCollection>;
  name: Scalars['String']['output'];
  parent?: Maybe<UploadFolderEntityResponse>;
  path: Scalars['String']['output'];
  pathId: Scalars['Int']['output'];
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};


export type UploadFolderChildrenArgs = {
  filters?: InputMaybe<UploadFolderFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UploadFolderFilesArgs = {
  filters?: InputMaybe<UploadFileFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type UploadFolderEntity = {
  __typename?: 'UploadFolderEntity';
  attributes?: Maybe<UploadFolder>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type UploadFolderEntityResponse = {
  __typename?: 'UploadFolderEntityResponse';
  data?: Maybe<UploadFolderEntity>;
};

export type UploadFolderEntityResponseCollection = {
  __typename?: 'UploadFolderEntityResponseCollection';
  data: Array<UploadFolderEntity>;
  meta: ResponseCollectionMeta;
};

export type UploadFolderFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<UploadFolderFiltersInput>>>;
  children?: InputMaybe<UploadFolderFiltersInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  files?: InputMaybe<UploadFileFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<UploadFolderFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<UploadFolderFiltersInput>>>;
  parent?: InputMaybe<UploadFolderFiltersInput>;
  path?: InputMaybe<StringFilterInput>;
  pathId?: InputMaybe<IntFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type UploadFolderInput = {
  children?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  files?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  name?: InputMaybe<Scalars['String']['input']>;
  parent?: InputMaybe<Scalars['ID']['input']>;
  path?: InputMaybe<Scalars['String']['input']>;
  pathId?: InputMaybe<Scalars['Int']['input']>;
};

export type UploadFolderRelationResponseCollection = {
  __typename?: 'UploadFolderRelationResponseCollection';
  data: Array<UploadFolderEntity>;
};

export type UserKey = {
  __typename?: 'UserKey';
  addedAt?: Maybe<Scalars['Long']['output']>;
  algo: Scalars['String']['output'];
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  devicePubB64: Scalars['String']['output'];
  label?: Maybe<Scalars['String']['output']>;
  payload: Scalars['JSON']['output'];
  revokedAt?: Maybe<Scalars['Long']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  userId: Scalars['String']['output'];
};

export type UserKeyEntity = {
  __typename?: 'UserKeyEntity';
  attributes?: Maybe<UserKey>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type UserKeyEntityResponse = {
  __typename?: 'UserKeyEntityResponse';
  data?: Maybe<UserKeyEntity>;
};

export type UserKeyEntityResponseCollection = {
  __typename?: 'UserKeyEntityResponseCollection';
  data: Array<UserKeyEntity>;
  meta: ResponseCollectionMeta;
};

export type UserKeyFiltersInput = {
  addedAt?: InputMaybe<LongFilterInput>;
  algo?: InputMaybe<StringFilterInput>;
  and?: InputMaybe<Array<InputMaybe<UserKeyFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  devicePubB64?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  label?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<UserKeyFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<UserKeyFiltersInput>>>;
  payload?: InputMaybe<JsonFilterInput>;
  revokedAt?: InputMaybe<LongFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  userId?: InputMaybe<StringFilterInput>;
};

export type UserKeyInput = {
  addedAt?: InputMaybe<Scalars['Long']['input']>;
  algo?: InputMaybe<Scalars['String']['input']>;
  devicePubB64?: InputMaybe<Scalars['String']['input']>;
  label?: InputMaybe<Scalars['String']['input']>;
  payload?: InputMaybe<Scalars['JSON']['input']>;
  revokedAt?: InputMaybe<Scalars['Long']['input']>;
  userId?: InputMaybe<Scalars['String']['input']>;
};

export type UsersPermissionsCreateRolePayload = {
  __typename?: 'UsersPermissionsCreateRolePayload';
  ok: Scalars['Boolean']['output'];
};

export type UsersPermissionsDeleteRolePayload = {
  __typename?: 'UsersPermissionsDeleteRolePayload';
  ok: Scalars['Boolean']['output'];
};

export type UsersPermissionsLoginInput = {
  identifier: Scalars['String']['input'];
  password: Scalars['String']['input'];
  provider?: Scalars['String']['input'];
};

export type UsersPermissionsLoginPayload = {
  __typename?: 'UsersPermissionsLoginPayload';
  jwt?: Maybe<Scalars['String']['output']>;
  user: UsersPermissionsMe;
};

export type UsersPermissionsMe = {
  __typename?: 'UsersPermissionsMe';
  blocked?: Maybe<Scalars['Boolean']['output']>;
  confirmed?: Maybe<Scalars['Boolean']['output']>;
  email?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  role?: Maybe<UsersPermissionsMeRole>;
  username: Scalars['String']['output'];
};

export type UsersPermissionsMeRole = {
  __typename?: 'UsersPermissionsMeRole';
  description?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  type?: Maybe<Scalars['String']['output']>;
};

export type UsersPermissionsPasswordPayload = {
  __typename?: 'UsersPermissionsPasswordPayload';
  ok: Scalars['Boolean']['output'];
};

export type UsersPermissionsPermission = {
  __typename?: 'UsersPermissionsPermission';
  action: Scalars['String']['output'];
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  role?: Maybe<UsersPermissionsRoleEntityResponse>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type UsersPermissionsPermissionEntity = {
  __typename?: 'UsersPermissionsPermissionEntity';
  attributes?: Maybe<UsersPermissionsPermission>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type UsersPermissionsPermissionFiltersInput = {
  action?: InputMaybe<StringFilterInput>;
  and?: InputMaybe<Array<InputMaybe<UsersPermissionsPermissionFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  not?: InputMaybe<UsersPermissionsPermissionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<UsersPermissionsPermissionFiltersInput>>>;
  role?: InputMaybe<UsersPermissionsRoleFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type UsersPermissionsPermissionRelationResponseCollection = {
  __typename?: 'UsersPermissionsPermissionRelationResponseCollection';
  data: Array<UsersPermissionsPermissionEntity>;
};

export type UsersPermissionsRegisterInput = {
  email: Scalars['String']['input'];
  password: Scalars['String']['input'];
  username: Scalars['String']['input'];
};

export type UsersPermissionsRole = {
  __typename?: 'UsersPermissionsRole';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  description?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  permissions?: Maybe<UsersPermissionsPermissionRelationResponseCollection>;
  type?: Maybe<Scalars['String']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users?: Maybe<UsersPermissionsUserRelationResponseCollection>;
};


export type UsersPermissionsRolePermissionsArgs = {
  filters?: InputMaybe<UsersPermissionsPermissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsRoleUsersArgs = {
  filters?: InputMaybe<UsersPermissionsUserFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type UsersPermissionsRoleEntity = {
  __typename?: 'UsersPermissionsRoleEntity';
  attributes?: Maybe<UsersPermissionsRole>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type UsersPermissionsRoleEntityResponse = {
  __typename?: 'UsersPermissionsRoleEntityResponse';
  data?: Maybe<UsersPermissionsRoleEntity>;
};

export type UsersPermissionsRoleEntityResponseCollection = {
  __typename?: 'UsersPermissionsRoleEntityResponseCollection';
  data: Array<UsersPermissionsRoleEntity>;
  meta: ResponseCollectionMeta;
};

export type UsersPermissionsRoleFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<UsersPermissionsRoleFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  description?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<UsersPermissionsRoleFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<UsersPermissionsRoleFiltersInput>>>;
  permissions?: InputMaybe<UsersPermissionsPermissionFiltersInput>;
  type?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type UsersPermissionsRoleInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  permissions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  type?: InputMaybe<Scalars['String']['input']>;
  users?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type UsersPermissionsUpdateRolePayload = {
  __typename?: 'UsersPermissionsUpdateRolePayload';
  ok: Scalars['Boolean']['output'];
};

export type UsersPermissionsUser = {
  __typename?: 'UsersPermissionsUser';
  acts?: Maybe<ActRelationResponseCollection>;
  actsVali?: Maybe<ActRelationResponseCollection>;
  api_keys?: Maybe<ApiKeyRelationResponseCollection>;
  arr1?: Maybe<Scalars['JSON']['output']>;
  arrdate?: Maybe<Scalars['DateTime']['output']>;
  askeds?: Maybe<OpenMissionRelationResponseCollection>;
  askms?: Maybe<AskmRelationResponseCollection>;
  asks?: Maybe<AskRelationResponseCollection>;
  askwants?: Maybe<AskwantRelationResponseCollection>;
  assistant_sessions?: Maybe<AssistantSessionRelationResponseCollection>;
  autoTranslate?: Maybe<Enum_Userspermissionsuser_Autotranslate>;
  auto_created_via?: Maybe<Enum_Userspermissionsuser_Auto_Created_Via>;
  availability_pref?: Maybe<Scalars['JSON']['output']>;
  bio?: Maybe<Scalars['String']['output']>;
  blocked?: Maybe<Scalars['Boolean']['output']>;
  chezin?: Maybe<ChezinEntityResponse>;
  city?: Maybe<Scalars['String']['output']>;
  confirmed?: Maybe<Scalars['Boolean']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  cuntries?: Maybe<CuntryRelationResponseCollection>;
  currency?: Maybe<Scalars['String']['output']>;
  cv_extracted_at?: Maybe<Scalars['DateTime']['output']>;
  cv_extraction?: Maybe<Scalars['JSON']['output']>;
  cv_url?: Maybe<UploadFileRelationResponseCollection>;
  deals?: Maybe<DealRelationResponseCollection>;
  declarationAt?: Maybe<Scalars['DateTime']['output']>;
  declarationLang?: Maybe<Scalars['String']['output']>;
  declarationVersion?: Maybe<Scalars['String']['output']>;
  declined?: Maybe<OpenMissionRelationResponseCollection>;
  declinedByP?: Maybe<OpenMissionRelationResponseCollection>;
  declinedm?: Maybe<OpenMashaabimRelationResponseCollection>;
  device_token?: Maybe<Scalars['String']['output']>;
  discordlink?: Maybe<Scalars['String']['output']>;
  discovery_pref?: Maybe<DiscoveryPrefEntityResponse>;
  email: Scalars['String']['output'];
  fblink?: Maybe<Scalars['String']['output']>;
  filtertags?: Maybe<FiltertagRelationResponseCollection>;
  findableByAgents?: Maybe<Scalars['Boolean']['output']>;
  finiapruvals?: Maybe<FiniapruvalRelationResponseCollection>;
  finnished_missions?: Maybe<FinnishedMissionRelationResponseCollection>;
  forum_last_seens?: Maybe<ForumLastSeenRelationResponseCollection>;
  frd?: Maybe<Enum_Userspermissionsuser_Frd>;
  free_person?: Maybe<Scalars['Int']['output']>;
  githubId?: Maybe<Scalars['String']['output']>;
  githubLinkedAt?: Maybe<Scalars['DateTime']['output']>;
  githubLogin?: Maybe<Scalars['String']['output']>;
  githublink?: Maybe<Scalars['String']['output']>;
  haamadas?: Maybe<HaamadaRelationResponseCollection>;
  halukasend?: Maybe<HalukaRelationResponseCollection>;
  halukasres?: Maybe<HalukaRelationResponseCollection>;
  haskama?: Maybe<Scalars['Long']['output']>;
  haskamac?: Maybe<Scalars['Long']['output']>;
  haskamaz?: Maybe<Scalars['Long']['output']>;
  hatzaas?: Maybe<HatzaaRelationResponseCollection>;
  hervachti?: Maybe<Scalars['Float']['output']>;
  hidePresence?: Maybe<Scalars['Boolean']['output']>;
  iGotMOneyForSheirut?: Maybe<SheirutRelationResponseCollection>;
  isSigned?: Maybe<Scalars['Boolean']['output']>;
  lang?: Maybe<Enum_Userspermissionsuser_Lang>;
  lat?: Maybe<Scalars['Float']['output']>;
  levManualAlready?: Maybe<Scalars['Boolean']['output']>;
  lng?: Maybe<Scalars['Float']['output']>;
  location?: Maybe<Array<Maybe<ComponentNewLocation>>>;
  machshirs?: Maybe<MachshirRelationResponseCollection>;
  mashaabims?: Maybe<MashaabimRelationResponseCollection>;
  mashabetahaliches?: Maybe<MashabetahalichRelationResponseCollection>;
  matanot_recipe_missions?: Maybe<MatanotRecipeMissionRelationResponseCollection>;
  matanot_recipe_resources?: Maybe<MatanotRecipeResourceRelationResponseCollection>;
  match_suggestions?: Maybe<MatchSuggestionRelationResponseCollection>;
  mesimabetahaliches?: Maybe<MesimabetahalichRelationResponseCollection>;
  messages?: Maybe<MessageRelationResponseCollection>;
  mission_offers?: Maybe<MissionOfferRelationResponseCollection>;
  missions_i_can_do?: Maybe<MissionRelationResponseCollection>;
  moachManualAlready?: Maybe<Scalars['Boolean']['output']>;
  nameArabic?: Maybe<Scalars['String']['output']>;
  nameCyrillic?: Maybe<Scalars['String']['output']>;
  nameHebrew?: Maybe<Scalars['String']['output']>;
  nameLatin?: Maybe<Scalars['String']['output']>;
  nego_mashes?: Maybe<NegoMashRelationResponseCollection>;
  negopendmissions?: Maybe<NegopendmissionRelationResponseCollection>;
  negotiations?: Maybe<NegotiationRelationResponseCollection>;
  negotiationsIparticipante?: Maybe<NegotiationRelationResponseCollection>;
  noMail?: Maybe<Scalars['Boolean']['output']>;
  noMoachGuide?: Maybe<Scalars['Boolean']['output']>;
  noOfHoursProject1?: Maybe<Scalars['Float']['output']>;
  onboarding_status?: Maybe<Enum_Userspermissionsuser_Onboarding_Status>;
  onboarding_track?: Maybe<Enum_Userspermissionsuser_Onboarding_Track>;
  open_missions?: Maybe<OpenMissionRelationResponseCollection>;
  opportunities?: Maybe<OpportunityRelationResponseCollection>;
  orders_held?: Maybe<OrderRelationResponseCollection>;
  outreach_received?: Maybe<OutreachRelationResponseCollection>;
  outreach_sent?: Maybe<OutreachRelationResponseCollection>;
  owned_matanots?: Maybe<MatanotRelationResponseCollection>;
  pendms?: Maybe<PendmRelationResponseCollection>;
  pendmsforme?: Maybe<PendmRelationResponseCollection>;
  personal_project?: Maybe<ProjectEntityResponse>;
  pgishas?: Maybe<PgishaRelationResponseCollection>;
  pgishasPendStrat?: Maybe<PgishaRelationResponseCollection>;
  pgishauserpends?: Maybe<PgishauserpendRelationResponseCollection>;
  pgishausers?: Maybe<PgishauserRelationResponseCollection>;
  pledges?: Maybe<PledgeRelationResponseCollection>;
  pmashes?: Maybe<PmashRelationResponseCollection>;
  positionsAuthor?: Maybe<PositionRelationResponseCollection>;
  preferCards?: Maybe<Scalars['Boolean']['output']>;
  pricing_pref?: Maybe<Scalars['JSON']['output']>;
  profilManualAlready?: Maybe<Scalars['Boolean']['output']>;
  profilePic?: Maybe<UploadFileEntityResponse>;
  project_plan_boards?: Maybe<ProjectPlanBoardRelationResponseCollection>;
  projects_1s?: Maybe<ProjectRelationResponseCollection>;
  provider?: Maybe<Scalars['String']['output']>;
  radius?: Maybe<Scalars['Long']['output']>;
  ratson_proposals?: Maybe<RatsonProposalRelationResponseCollection>;
  ratson_shares?: Maybe<RatsonShareRelationResponseCollection>;
  ratsons?: Maybe<RatsonRelationResponseCollection>;
  ratsons_offered?: Maybe<RatsonRelationResponseCollection>;
  resource_bookings?: Maybe<ResourceBookingRelationResponseCollection>;
  rikmashes?: Maybe<RikmashRelationResponseCollection>;
  rishonvesopen?: Maybe<OpenMissionRelationResponseCollection>;
  role?: Maybe<UsersPermissionsRoleEntityResponse>;
  sales?: Maybe<SaleRelationResponseCollection>;
  sales_as_customer?: Maybe<SaleRelationResponseCollection>;
  sales_reported?: Maybe<SaleRelationResponseCollection>;
  sheirutnegos?: Maybe<SheirutnegoRelationResponseCollection>;
  sheirutpends?: Maybe<SheirutpendRelationResponseCollection>;
  sheiruts?: Maybe<SheirutRelationResponseCollection>;
  sheiruts_iCanGetMonay?: Maybe<SheirutRelationResponseCollection>;
  shekelsPerHoureProject1?: Maybe<Scalars['Float']['output']>;
  site_share_contributions?: Maybe<SiteShareContributionRelationResponseCollection>;
  skills?: Maybe<SkillRelationResponseCollection>;
  socketId?: Maybe<Scalars['String']['output']>;
  sphmin?: Maybe<Scalars['Float']['output']>;
  sps?: Maybe<SpRelationResponseCollection>;
  stipend_payments_funded?: Maybe<StipendPaymentRelationResponseCollection>;
  stipend_payments_received?: Maybe<StipendPaymentRelationResponseCollection>;
  stipend_pledges_funded?: Maybe<StipendPledgeRelationResponseCollection>;
  stipend_pledges_received?: Maybe<StipendPledgeRelationResponseCollection>;
  stipend_programs_funded?: Maybe<StipendProgramRelationResponseCollection>;
  tafkidims?: Maybe<TafkidimRelationResponseCollection>;
  telegramId?: Maybe<Scalars['String']['output']>;
  timeForVid?: Maybe<Scalars['DateTime']['output']>;
  timers?: Maybe<TimerRelationResponseCollection>;
  twiterlink?: Maybe<Scalars['String']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  username: Scalars['String']['output'];
  vallues?: Maybe<VallueRelationResponseCollection>;
  valueNoticeSeen?: Maybe<Scalars['Boolean']['output']>;
  videoval?: Maybe<Scalars['Boolean']['output']>;
  votes?: Maybe<VoteRelationResponseCollection>;
  wants?: Maybe<WantRelationResponseCollection>;
  welcom_tops?: Maybe<WelcomTopRelationResponseCollection>;
  work_ways?: Maybe<WorkWayRelationResponseCollection>;
  worldwideAt?: Maybe<Scalars['DateTime']['output']>;
  worldwideLang?: Maybe<Scalars['String']['output']>;
  worldwideVersion?: Maybe<Scalars['String']['output']>;
  zohars?: Maybe<ZoharRelationResponseCollection>;
};


export type UsersPermissionsUserActsArgs = {
  filters?: InputMaybe<ActFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserActsValiArgs = {
  filters?: InputMaybe<ActFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserApi_KeysArgs = {
  filters?: InputMaybe<ApiKeyFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserAskedsArgs = {
  filters?: InputMaybe<OpenMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserAskmsArgs = {
  filters?: InputMaybe<AskmFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserAsksArgs = {
  filters?: InputMaybe<AskFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserAskwantsArgs = {
  filters?: InputMaybe<AskwantFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserAssistant_SessionsArgs = {
  filters?: InputMaybe<AssistantSessionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserCuntriesArgs = {
  filters?: InputMaybe<CuntryFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserCv_UrlArgs = {
  filters?: InputMaybe<UploadFileFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserDealsArgs = {
  filters?: InputMaybe<DealFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserDeclinedArgs = {
  filters?: InputMaybe<OpenMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserDeclinedByPArgs = {
  filters?: InputMaybe<OpenMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserDeclinedmArgs = {
  filters?: InputMaybe<OpenMashaabimFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserFiltertagsArgs = {
  filters?: InputMaybe<FiltertagFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserFiniapruvalsArgs = {
  filters?: InputMaybe<FiniapruvalFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserFinnished_MissionsArgs = {
  filters?: InputMaybe<FinnishedMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserForum_Last_SeensArgs = {
  filters?: InputMaybe<ForumLastSeenFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserHaamadasArgs = {
  filters?: InputMaybe<HaamadaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserHalukasendArgs = {
  filters?: InputMaybe<HalukaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserHalukasresArgs = {
  filters?: InputMaybe<HalukaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserHatzaasArgs = {
  filters?: InputMaybe<HatzaaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserIGotMOneyForSheirutArgs = {
  filters?: InputMaybe<SheirutFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserLocationArgs = {
  filters?: InputMaybe<ComponentNewLocationFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserMachshirsArgs = {
  filters?: InputMaybe<MachshirFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserMashaabimsArgs = {
  filters?: InputMaybe<MashaabimFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserMashabetahalichesArgs = {
  filters?: InputMaybe<MashabetahalichFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserMatanot_Recipe_MissionsArgs = {
  filters?: InputMaybe<MatanotRecipeMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserMatanot_Recipe_ResourcesArgs = {
  filters?: InputMaybe<MatanotRecipeResourceFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserMatch_SuggestionsArgs = {
  filters?: InputMaybe<MatchSuggestionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserMesimabetahalichesArgs = {
  filters?: InputMaybe<MesimabetahalichFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserMessagesArgs = {
  filters?: InputMaybe<MessageFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserMission_OffersArgs = {
  filters?: InputMaybe<MissionOfferFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserMissions_I_Can_DoArgs = {
  filters?: InputMaybe<MissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserNego_MashesArgs = {
  filters?: InputMaybe<NegoMashFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserNegopendmissionsArgs = {
  filters?: InputMaybe<NegopendmissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserNegotiationsArgs = {
  filters?: InputMaybe<NegotiationFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserNegotiationsIparticipanteArgs = {
  filters?: InputMaybe<NegotiationFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserOpen_MissionsArgs = {
  filters?: InputMaybe<OpenMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserOpportunitiesArgs = {
  filters?: InputMaybe<OpportunityFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserOrders_HeldArgs = {
  filters?: InputMaybe<OrderFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserOutreach_ReceivedArgs = {
  filters?: InputMaybe<OutreachFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserOutreach_SentArgs = {
  filters?: InputMaybe<OutreachFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserOwned_MatanotsArgs = {
  filters?: InputMaybe<MatanotFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserPendmsArgs = {
  filters?: InputMaybe<PendmFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserPendmsformeArgs = {
  filters?: InputMaybe<PendmFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserPgishasArgs = {
  filters?: InputMaybe<PgishaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserPgishasPendStratArgs = {
  filters?: InputMaybe<PgishaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserPgishauserpendsArgs = {
  filters?: InputMaybe<PgishauserpendFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserPgishausersArgs = {
  filters?: InputMaybe<PgishauserFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserPledgesArgs = {
  filters?: InputMaybe<PledgeFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserPmashesArgs = {
  filters?: InputMaybe<PmashFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserPositionsAuthorArgs = {
  filters?: InputMaybe<PositionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserProject_Plan_BoardsArgs = {
  filters?: InputMaybe<ProjectPlanBoardFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserProjects_1sArgs = {
  filters?: InputMaybe<ProjectFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserRatson_ProposalsArgs = {
  filters?: InputMaybe<RatsonProposalFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserRatson_SharesArgs = {
  filters?: InputMaybe<RatsonShareFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserRatsonsArgs = {
  filters?: InputMaybe<RatsonFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserRatsons_OfferedArgs = {
  filters?: InputMaybe<RatsonFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserResource_BookingsArgs = {
  filters?: InputMaybe<ResourceBookingFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserRikmashesArgs = {
  filters?: InputMaybe<RikmashFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserRishonvesopenArgs = {
  filters?: InputMaybe<OpenMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserSalesArgs = {
  filters?: InputMaybe<SaleFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserSales_As_CustomerArgs = {
  filters?: InputMaybe<SaleFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserSales_ReportedArgs = {
  filters?: InputMaybe<SaleFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserSheirutnegosArgs = {
  filters?: InputMaybe<SheirutnegoFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserSheirutpendsArgs = {
  filters?: InputMaybe<SheirutpendFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserSheirutsArgs = {
  filters?: InputMaybe<SheirutFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserSheiruts_ICanGetMonayArgs = {
  filters?: InputMaybe<SheirutFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserSite_Share_ContributionsArgs = {
  filters?: InputMaybe<SiteShareContributionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserSkillsArgs = {
  filters?: InputMaybe<SkillFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserSpsArgs = {
  filters?: InputMaybe<SpFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserStipend_Payments_FundedArgs = {
  filters?: InputMaybe<StipendPaymentFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserStipend_Payments_ReceivedArgs = {
  filters?: InputMaybe<StipendPaymentFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserStipend_Pledges_FundedArgs = {
  filters?: InputMaybe<StipendPledgeFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserStipend_Pledges_ReceivedArgs = {
  filters?: InputMaybe<StipendPledgeFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserStipend_Programs_FundedArgs = {
  filters?: InputMaybe<StipendProgramFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserTafkidimsArgs = {
  filters?: InputMaybe<TafkidimFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserTimersArgs = {
  filters?: InputMaybe<TimerFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserValluesArgs = {
  filters?: InputMaybe<VallueFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserVotesArgs = {
  filters?: InputMaybe<VoteFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserWantsArgs = {
  filters?: InputMaybe<WantFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserWelcom_TopsArgs = {
  filters?: InputMaybe<WelcomTopFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserWork_WaysArgs = {
  filters?: InputMaybe<WorkWayFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type UsersPermissionsUserZoharsArgs = {
  filters?: InputMaybe<ZoharFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type UsersPermissionsUserEntity = {
  __typename?: 'UsersPermissionsUserEntity';
  attributes?: Maybe<UsersPermissionsUser>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type UsersPermissionsUserEntityResponse = {
  __typename?: 'UsersPermissionsUserEntityResponse';
  data?: Maybe<UsersPermissionsUserEntity>;
};

export type UsersPermissionsUserEntityResponseCollection = {
  __typename?: 'UsersPermissionsUserEntityResponseCollection';
  data: Array<UsersPermissionsUserEntity>;
  meta: ResponseCollectionMeta;
};

export type UsersPermissionsUserFiltersInput = {
  acts?: InputMaybe<ActFiltersInput>;
  actsVali?: InputMaybe<ActFiltersInput>;
  and?: InputMaybe<Array<InputMaybe<UsersPermissionsUserFiltersInput>>>;
  api_keys?: InputMaybe<ApiKeyFiltersInput>;
  arr1?: InputMaybe<JsonFilterInput>;
  arrdate?: InputMaybe<DateTimeFilterInput>;
  askeds?: InputMaybe<OpenMissionFiltersInput>;
  askms?: InputMaybe<AskmFiltersInput>;
  asks?: InputMaybe<AskFiltersInput>;
  askwants?: InputMaybe<AskwantFiltersInput>;
  assistant_sessions?: InputMaybe<AssistantSessionFiltersInput>;
  autoTranslate?: InputMaybe<StringFilterInput>;
  auto_created_via?: InputMaybe<StringFilterInput>;
  availability_pref?: InputMaybe<JsonFilterInput>;
  bio?: InputMaybe<StringFilterInput>;
  blocked?: InputMaybe<BooleanFilterInput>;
  chezin?: InputMaybe<ChezinFiltersInput>;
  city?: InputMaybe<StringFilterInput>;
  confirmationToken?: InputMaybe<StringFilterInput>;
  confirmed?: InputMaybe<BooleanFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  cuntries?: InputMaybe<CuntryFiltersInput>;
  currency?: InputMaybe<StringFilterInput>;
  cv_extracted_at?: InputMaybe<DateTimeFilterInput>;
  cv_extraction?: InputMaybe<JsonFilterInput>;
  deals?: InputMaybe<DealFiltersInput>;
  declarationAt?: InputMaybe<DateTimeFilterInput>;
  declarationLang?: InputMaybe<StringFilterInput>;
  declarationVersion?: InputMaybe<StringFilterInput>;
  declined?: InputMaybe<OpenMissionFiltersInput>;
  declinedByP?: InputMaybe<OpenMissionFiltersInput>;
  declinedm?: InputMaybe<OpenMashaabimFiltersInput>;
  device_token?: InputMaybe<StringFilterInput>;
  discordlink?: InputMaybe<StringFilterInput>;
  discovery_pref?: InputMaybe<DiscoveryPrefFiltersInput>;
  email?: InputMaybe<StringFilterInput>;
  fblink?: InputMaybe<StringFilterInput>;
  filtertags?: InputMaybe<FiltertagFiltersInput>;
  findableByAgents?: InputMaybe<BooleanFilterInput>;
  finiapruvals?: InputMaybe<FiniapruvalFiltersInput>;
  finnished_missions?: InputMaybe<FinnishedMissionFiltersInput>;
  forum_last_seens?: InputMaybe<ForumLastSeenFiltersInput>;
  frd?: InputMaybe<StringFilterInput>;
  free_person?: InputMaybe<IntFilterInput>;
  githubId?: InputMaybe<StringFilterInput>;
  githubLinkedAt?: InputMaybe<DateTimeFilterInput>;
  githubLogin?: InputMaybe<StringFilterInput>;
  githublink?: InputMaybe<StringFilterInput>;
  haamadas?: InputMaybe<HaamadaFiltersInput>;
  halukasend?: InputMaybe<HalukaFiltersInput>;
  halukasres?: InputMaybe<HalukaFiltersInput>;
  haskama?: InputMaybe<LongFilterInput>;
  haskamac?: InputMaybe<LongFilterInput>;
  haskamaz?: InputMaybe<LongFilterInput>;
  hatzaas?: InputMaybe<HatzaaFiltersInput>;
  hervachti?: InputMaybe<FloatFilterInput>;
  hidePresence?: InputMaybe<BooleanFilterInput>;
  iGotMOneyForSheirut?: InputMaybe<SheirutFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  isSigned?: InputMaybe<BooleanFilterInput>;
  lang?: InputMaybe<StringFilterInput>;
  lat?: InputMaybe<FloatFilterInput>;
  levManualAlready?: InputMaybe<BooleanFilterInput>;
  lng?: InputMaybe<FloatFilterInput>;
  location?: InputMaybe<ComponentNewLocationFiltersInput>;
  machshirs?: InputMaybe<MachshirFiltersInput>;
  mashaabims?: InputMaybe<MashaabimFiltersInput>;
  mashabetahaliches?: InputMaybe<MashabetahalichFiltersInput>;
  matanot_recipe_missions?: InputMaybe<MatanotRecipeMissionFiltersInput>;
  matanot_recipe_resources?: InputMaybe<MatanotRecipeResourceFiltersInput>;
  match_suggestions?: InputMaybe<MatchSuggestionFiltersInput>;
  mesimabetahaliches?: InputMaybe<MesimabetahalichFiltersInput>;
  messages?: InputMaybe<MessageFiltersInput>;
  mission_offers?: InputMaybe<MissionOfferFiltersInput>;
  missions_i_can_do?: InputMaybe<MissionFiltersInput>;
  moachManualAlready?: InputMaybe<BooleanFilterInput>;
  nameArabic?: InputMaybe<StringFilterInput>;
  nameCyrillic?: InputMaybe<StringFilterInput>;
  nameHebrew?: InputMaybe<StringFilterInput>;
  nameLatin?: InputMaybe<StringFilterInput>;
  nego_mashes?: InputMaybe<NegoMashFiltersInput>;
  negopendmissions?: InputMaybe<NegopendmissionFiltersInput>;
  negotiations?: InputMaybe<NegotiationFiltersInput>;
  negotiationsIparticipante?: InputMaybe<NegotiationFiltersInput>;
  noMail?: InputMaybe<BooleanFilterInput>;
  noMoachGuide?: InputMaybe<BooleanFilterInput>;
  noOfHoursProject1?: InputMaybe<FloatFilterInput>;
  not?: InputMaybe<UsersPermissionsUserFiltersInput>;
  onboarding_status?: InputMaybe<StringFilterInput>;
  onboarding_track?: InputMaybe<StringFilterInput>;
  open_missions?: InputMaybe<OpenMissionFiltersInput>;
  opportunities?: InputMaybe<OpportunityFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<UsersPermissionsUserFiltersInput>>>;
  orders_held?: InputMaybe<OrderFiltersInput>;
  outreach_received?: InputMaybe<OutreachFiltersInput>;
  outreach_sent?: InputMaybe<OutreachFiltersInput>;
  owned_matanots?: InputMaybe<MatanotFiltersInput>;
  password?: InputMaybe<StringFilterInput>;
  pendms?: InputMaybe<PendmFiltersInput>;
  pendmsforme?: InputMaybe<PendmFiltersInput>;
  personal_project?: InputMaybe<ProjectFiltersInput>;
  pgishas?: InputMaybe<PgishaFiltersInput>;
  pgishasPendStrat?: InputMaybe<PgishaFiltersInput>;
  pgishauserpends?: InputMaybe<PgishauserpendFiltersInput>;
  pgishausers?: InputMaybe<PgishauserFiltersInput>;
  pledges?: InputMaybe<PledgeFiltersInput>;
  pmashes?: InputMaybe<PmashFiltersInput>;
  positionsAuthor?: InputMaybe<PositionFiltersInput>;
  preferCards?: InputMaybe<BooleanFilterInput>;
  pricing_pref?: InputMaybe<JsonFilterInput>;
  profilManualAlready?: InputMaybe<BooleanFilterInput>;
  project_plan_boards?: InputMaybe<ProjectPlanBoardFiltersInput>;
  projects_1s?: InputMaybe<ProjectFiltersInput>;
  provider?: InputMaybe<StringFilterInput>;
  radius?: InputMaybe<LongFilterInput>;
  ratson_proposals?: InputMaybe<RatsonProposalFiltersInput>;
  ratson_shares?: InputMaybe<RatsonShareFiltersInput>;
  ratsons?: InputMaybe<RatsonFiltersInput>;
  ratsons_offered?: InputMaybe<RatsonFiltersInput>;
  resetPasswordToken?: InputMaybe<StringFilterInput>;
  resource_bookings?: InputMaybe<ResourceBookingFiltersInput>;
  rikmashes?: InputMaybe<RikmashFiltersInput>;
  rishonvesopen?: InputMaybe<OpenMissionFiltersInput>;
  role?: InputMaybe<UsersPermissionsRoleFiltersInput>;
  sales?: InputMaybe<SaleFiltersInput>;
  sales_as_customer?: InputMaybe<SaleFiltersInput>;
  sales_reported?: InputMaybe<SaleFiltersInput>;
  sheirutnegos?: InputMaybe<SheirutnegoFiltersInput>;
  sheirutpends?: InputMaybe<SheirutpendFiltersInput>;
  sheiruts?: InputMaybe<SheirutFiltersInput>;
  sheiruts_iCanGetMonay?: InputMaybe<SheirutFiltersInput>;
  shekelsPerHoureProject1?: InputMaybe<FloatFilterInput>;
  site_share_contributions?: InputMaybe<SiteShareContributionFiltersInput>;
  skills?: InputMaybe<SkillFiltersInput>;
  socketId?: InputMaybe<StringFilterInput>;
  sphmin?: InputMaybe<FloatFilterInput>;
  sps?: InputMaybe<SpFiltersInput>;
  stipend_payments_funded?: InputMaybe<StipendPaymentFiltersInput>;
  stipend_payments_received?: InputMaybe<StipendPaymentFiltersInput>;
  stipend_pledges_funded?: InputMaybe<StipendPledgeFiltersInput>;
  stipend_pledges_received?: InputMaybe<StipendPledgeFiltersInput>;
  stipend_programs_funded?: InputMaybe<StipendProgramFiltersInput>;
  tafkidims?: InputMaybe<TafkidimFiltersInput>;
  telegramId?: InputMaybe<StringFilterInput>;
  timeForVid?: InputMaybe<DateTimeFilterInput>;
  timers?: InputMaybe<TimerFiltersInput>;
  twiterlink?: InputMaybe<StringFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  username?: InputMaybe<StringFilterInput>;
  vallues?: InputMaybe<VallueFiltersInput>;
  valueNoticeSeen?: InputMaybe<BooleanFilterInput>;
  videoval?: InputMaybe<BooleanFilterInput>;
  votes?: InputMaybe<VoteFiltersInput>;
  wants?: InputMaybe<WantFiltersInput>;
  welcom_tops?: InputMaybe<WelcomTopFiltersInput>;
  work_ways?: InputMaybe<WorkWayFiltersInput>;
  worldwideAt?: InputMaybe<DateTimeFilterInput>;
  worldwideLang?: InputMaybe<StringFilterInput>;
  worldwideVersion?: InputMaybe<StringFilterInput>;
  zohars?: InputMaybe<ZoharFiltersInput>;
};

export type UsersPermissionsUserInput = {
  acts?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  actsVali?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  api_keys?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  arr1?: InputMaybe<Scalars['JSON']['input']>;
  arrdate?: InputMaybe<Scalars['DateTime']['input']>;
  askeds?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  askms?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  asks?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  askwants?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  assistant_sessions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  autoTranslate?: InputMaybe<Enum_Userspermissionsuser_Autotranslate>;
  auto_created_via?: InputMaybe<Enum_Userspermissionsuser_Auto_Created_Via>;
  availability_pref?: InputMaybe<Scalars['JSON']['input']>;
  bio?: InputMaybe<Scalars['String']['input']>;
  blocked?: InputMaybe<Scalars['Boolean']['input']>;
  chezin?: InputMaybe<Scalars['ID']['input']>;
  city?: InputMaybe<Scalars['String']['input']>;
  confirmationToken?: InputMaybe<Scalars['String']['input']>;
  confirmed?: InputMaybe<Scalars['Boolean']['input']>;
  cuntries?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  currency?: InputMaybe<Scalars['String']['input']>;
  cv_extracted_at?: InputMaybe<Scalars['DateTime']['input']>;
  cv_extraction?: InputMaybe<Scalars['JSON']['input']>;
  cv_url?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  deals?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  declarationAt?: InputMaybe<Scalars['DateTime']['input']>;
  declarationLang?: InputMaybe<Scalars['String']['input']>;
  declarationVersion?: InputMaybe<Scalars['String']['input']>;
  declined?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  declinedByP?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  declinedm?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  device_token?: InputMaybe<Scalars['String']['input']>;
  discordlink?: InputMaybe<Scalars['String']['input']>;
  discovery_pref?: InputMaybe<Scalars['ID']['input']>;
  email?: InputMaybe<Scalars['String']['input']>;
  fblink?: InputMaybe<Scalars['String']['input']>;
  filtertags?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  findableByAgents?: InputMaybe<Scalars['Boolean']['input']>;
  finiapruvals?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  finnished_missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  forum_last_seens?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  frd?: InputMaybe<Enum_Userspermissionsuser_Frd>;
  free_person?: InputMaybe<Scalars['Int']['input']>;
  githubId?: InputMaybe<Scalars['String']['input']>;
  githubLinkedAt?: InputMaybe<Scalars['DateTime']['input']>;
  githubLogin?: InputMaybe<Scalars['String']['input']>;
  githublink?: InputMaybe<Scalars['String']['input']>;
  haamadas?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  halukasend?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  halukasres?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  haskama?: InputMaybe<Scalars['Long']['input']>;
  haskamac?: InputMaybe<Scalars['Long']['input']>;
  haskamaz?: InputMaybe<Scalars['Long']['input']>;
  hatzaas?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  hervachti?: InputMaybe<Scalars['Float']['input']>;
  hidePresence?: InputMaybe<Scalars['Boolean']['input']>;
  iGotMOneyForSheirut?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  isSigned?: InputMaybe<Scalars['Boolean']['input']>;
  lang?: InputMaybe<Enum_Userspermissionsuser_Lang>;
  lat?: InputMaybe<Scalars['Float']['input']>;
  levManualAlready?: InputMaybe<Scalars['Boolean']['input']>;
  lng?: InputMaybe<Scalars['Float']['input']>;
  location?: InputMaybe<Array<InputMaybe<ComponentNewLocationInput>>>;
  machshirs?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  mashaabims?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  mashabetahaliches?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  matanot_recipe_missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  matanot_recipe_resources?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  match_suggestions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  mesimabetahaliches?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  messages?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  mission_offers?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  missions_i_can_do?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  moachManualAlready?: InputMaybe<Scalars['Boolean']['input']>;
  nameArabic?: InputMaybe<Scalars['String']['input']>;
  nameCyrillic?: InputMaybe<Scalars['String']['input']>;
  nameHebrew?: InputMaybe<Scalars['String']['input']>;
  nameLatin?: InputMaybe<Scalars['String']['input']>;
  nego_mashes?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  negopendmissions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  negotiations?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  negotiationsIparticipante?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  noMail?: InputMaybe<Scalars['Boolean']['input']>;
  noMoachGuide?: InputMaybe<Scalars['Boolean']['input']>;
  noOfHoursProject1?: InputMaybe<Scalars['Float']['input']>;
  onboarding_status?: InputMaybe<Enum_Userspermissionsuser_Onboarding_Status>;
  onboarding_track?: InputMaybe<Enum_Userspermissionsuser_Onboarding_Track>;
  open_missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  opportunities?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  orders_held?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  outreach_received?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  outreach_sent?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  owned_matanots?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  password?: InputMaybe<Scalars['String']['input']>;
  pendms?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pendmsforme?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  personal_project?: InputMaybe<Scalars['ID']['input']>;
  pgishas?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pgishasPendStrat?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pgishauserpends?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pgishausers?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pledges?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pmashes?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  positionsAuthor?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  preferCards?: InputMaybe<Scalars['Boolean']['input']>;
  pricing_pref?: InputMaybe<Scalars['JSON']['input']>;
  profilManualAlready?: InputMaybe<Scalars['Boolean']['input']>;
  profilePic?: InputMaybe<Scalars['ID']['input']>;
  project_plan_boards?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  projects_1s?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  provider?: InputMaybe<Scalars['String']['input']>;
  radius?: InputMaybe<Scalars['Long']['input']>;
  ratson_proposals?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  ratson_shares?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  ratsons?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  ratsons_offered?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  resetPasswordToken?: InputMaybe<Scalars['String']['input']>;
  resource_bookings?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  rikmashes?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  rishonvesopen?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  role?: InputMaybe<Scalars['ID']['input']>;
  sales?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sales_as_customer?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sales_reported?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sheirutnegos?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sheirutpends?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sheiruts?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sheiruts_iCanGetMonay?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  shekelsPerHoureProject1?: InputMaybe<Scalars['Float']['input']>;
  site_share_contributions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  skills?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  socketId?: InputMaybe<Scalars['String']['input']>;
  sphmin?: InputMaybe<Scalars['Float']['input']>;
  sps?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  stipend_payments_funded?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  stipend_payments_received?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  stipend_pledges_funded?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  stipend_pledges_received?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  stipend_programs_funded?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  tafkidims?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  telegramId?: InputMaybe<Scalars['String']['input']>;
  timeForVid?: InputMaybe<Scalars['DateTime']['input']>;
  timers?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  twiterlink?: InputMaybe<Scalars['String']['input']>;
  username?: InputMaybe<Scalars['String']['input']>;
  vallues?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  valueNoticeSeen?: InputMaybe<Scalars['Boolean']['input']>;
  videoval?: InputMaybe<Scalars['Boolean']['input']>;
  votes?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  wants?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  welcom_tops?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  work_ways?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  worldwideAt?: InputMaybe<Scalars['DateTime']['input']>;
  worldwideLang?: InputMaybe<Scalars['String']['input']>;
  worldwideVersion?: InputMaybe<Scalars['String']['input']>;
  zohars?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type UsersPermissionsUserRelationResponseCollection = {
  __typename?: 'UsersPermissionsUserRelationResponseCollection';
  data: Array<UsersPermissionsUserEntity>;
};

export type Vallue = {
  __typename?: 'Vallue';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  decisions?: Maybe<DecisionRelationResponseCollection>;
  decisionsles?: Maybe<DecisionRelationResponseCollection>;
  descrip?: Maybe<Scalars['String']['output']>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<VallueRelationResponseCollection>;
  open_missions?: Maybe<OpenMissionRelationResponseCollection>;
  pendms?: Maybe<PendmRelationResponseCollection>;
  projects?: Maybe<ProjectRelationResponseCollection>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  ratsons?: Maybe<RatsonRelationResponseCollection>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users?: Maybe<UsersPermissionsUserRelationResponseCollection>;
  valueName: Scalars['String']['output'];
};


export type VallueDecisionsArgs = {
  filters?: InputMaybe<DecisionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type VallueDecisionslesArgs = {
  filters?: InputMaybe<DecisionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type VallueLocalizationsArgs = {
  filters?: InputMaybe<VallueFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type VallueOpen_MissionsArgs = {
  filters?: InputMaybe<OpenMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type ValluePendmsArgs = {
  filters?: InputMaybe<PendmFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type VallueProjectsArgs = {
  filters?: InputMaybe<ProjectFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type VallueRatsonsArgs = {
  filters?: InputMaybe<RatsonFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type VallueUsersArgs = {
  filters?: InputMaybe<UsersPermissionsUserFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type VallueEntity = {
  __typename?: 'VallueEntity';
  attributes?: Maybe<Vallue>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type VallueEntityResponse = {
  __typename?: 'VallueEntityResponse';
  data?: Maybe<VallueEntity>;
};

export type VallueEntityResponseCollection = {
  __typename?: 'VallueEntityResponseCollection';
  data: Array<VallueEntity>;
  meta: ResponseCollectionMeta;
};

export type VallueFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<VallueFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  decisions?: InputMaybe<DecisionFiltersInput>;
  decisionsles?: InputMaybe<DecisionFiltersInput>;
  descrip?: InputMaybe<StringFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<VallueFiltersInput>;
  not?: InputMaybe<VallueFiltersInput>;
  open_missions?: InputMaybe<OpenMissionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<VallueFiltersInput>>>;
  pendms?: InputMaybe<PendmFiltersInput>;
  projects?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  ratsons?: InputMaybe<RatsonFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users?: InputMaybe<UsersPermissionsUserFiltersInput>;
  valueName?: InputMaybe<StringFilterInput>;
};

export type VallueInput = {
  decisions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  decisionsles?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  descrip?: InputMaybe<Scalars['String']['input']>;
  open_missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pendms?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  projects?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  ratsons?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  users?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  valueName?: InputMaybe<Scalars['String']['input']>;
};

export type VallueRelationResponseCollection = {
  __typename?: 'VallueRelationResponseCollection';
  data: Array<VallueEntity>;
};

export type Vote = {
  __typename?: 'Vote';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  deas?: Maybe<DeaRelationResponseCollection>;
  decision?: Maybe<DecisionEntityResponse>;
  hazbaah?: Maybe<HazbaahEntityResponse>;
  item_idx?: Maybe<Scalars['Int']['output']>;
  item_kind?: Maybe<Enum_Vote_Item_Kind>;
  matanotpend?: Maybe<MatanotpendEntityResponse>;
  nego?: Maybe<NegoEntityResponse>;
  ok?: Maybe<Scalars['Boolean']['output']>;
  order?: Maybe<Scalars['Int']['output']>;
  ratson?: Maybe<RatsonEntityResponse>;
  ratson_proposal?: Maybe<RatsonProposalEntityResponse>;
  sheirut?: Maybe<SheirutEntityResponse>;
  sheirutpend?: Maybe<SheirutpendEntityResponse>;
  timer?: Maybe<TimerEntityResponse>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
  what?: Maybe<Scalars['Boolean']['output']>;
  why?: Maybe<Scalars['String']['output']>;
};


export type VoteDeasArgs = {
  filters?: InputMaybe<DeaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type VoteEntity = {
  __typename?: 'VoteEntity';
  attributes?: Maybe<Vote>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type VoteEntityResponse = {
  __typename?: 'VoteEntityResponse';
  data?: Maybe<VoteEntity>;
};

export type VoteEntityResponseCollection = {
  __typename?: 'VoteEntityResponseCollection';
  data: Array<VoteEntity>;
  meta: ResponseCollectionMeta;
};

export type VoteFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<VoteFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  deas?: InputMaybe<DeaFiltersInput>;
  decision?: InputMaybe<DecisionFiltersInput>;
  hazbaah?: InputMaybe<HazbaahFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  item_idx?: InputMaybe<IntFilterInput>;
  item_kind?: InputMaybe<StringFilterInput>;
  matanotpend?: InputMaybe<MatanotpendFiltersInput>;
  nego?: InputMaybe<NegoFiltersInput>;
  not?: InputMaybe<VoteFiltersInput>;
  ok?: InputMaybe<BooleanFilterInput>;
  or?: InputMaybe<Array<InputMaybe<VoteFiltersInput>>>;
  order?: InputMaybe<IntFilterInput>;
  ratson?: InputMaybe<RatsonFiltersInput>;
  ratson_proposal?: InputMaybe<RatsonProposalFiltersInput>;
  sheirut?: InputMaybe<SheirutFiltersInput>;
  sheirutpend?: InputMaybe<SheirutpendFiltersInput>;
  timer?: InputMaybe<TimerFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
  what?: InputMaybe<BooleanFilterInput>;
  why?: InputMaybe<StringFilterInput>;
};

export type VoteInput = {
  deas?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  decision?: InputMaybe<Scalars['ID']['input']>;
  hazbaah?: InputMaybe<Scalars['ID']['input']>;
  item_idx?: InputMaybe<Scalars['Int']['input']>;
  item_kind?: InputMaybe<Enum_Vote_Item_Kind>;
  matanotpend?: InputMaybe<Scalars['ID']['input']>;
  nego?: InputMaybe<Scalars['ID']['input']>;
  ok?: InputMaybe<Scalars['Boolean']['input']>;
  order?: InputMaybe<Scalars['Int']['input']>;
  ratson?: InputMaybe<Scalars['ID']['input']>;
  ratson_proposal?: InputMaybe<Scalars['ID']['input']>;
  sheirut?: InputMaybe<Scalars['ID']['input']>;
  sheirutpend?: InputMaybe<Scalars['ID']['input']>;
  timer?: InputMaybe<Scalars['ID']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
  what?: InputMaybe<Scalars['Boolean']['input']>;
  why?: InputMaybe<Scalars['String']['input']>;
};

export type VoteRelationResponseCollection = {
  __typename?: 'VoteRelationResponseCollection';
  data: Array<VoteEntity>;
};

export type Want = {
  __typename?: 'Want';
  amountalready?: Maybe<Scalars['Float']['output']>;
  appruved?: Maybe<Scalars['Boolean']['output']>;
  archived?: Maybe<Scalars['Boolean']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  finnish?: Maybe<Scalars['DateTime']['output']>;
  halukas?: Maybe<HalukaRelationResponseCollection>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<WantRelationResponseCollection>;
  monters?: Maybe<MonterRelationResponseCollection>;
  sheirut?: Maybe<SheirutEntityResponse>;
  starte?: Maybe<Scalars['DateTime']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
};


export type WantHalukasArgs = {
  filters?: InputMaybe<HalukaFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type WantLocalizationsArgs = {
  filters?: InputMaybe<WantFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type WantMontersArgs = {
  filters?: InputMaybe<MonterFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type WantEntity = {
  __typename?: 'WantEntity';
  attributes?: Maybe<Want>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type WantEntityResponse = {
  __typename?: 'WantEntityResponse';
  data?: Maybe<WantEntity>;
};

export type WantEntityResponseCollection = {
  __typename?: 'WantEntityResponseCollection';
  data: Array<WantEntity>;
  meta: ResponseCollectionMeta;
};

export type WantFiltersInput = {
  amountalready?: InputMaybe<FloatFilterInput>;
  and?: InputMaybe<Array<InputMaybe<WantFiltersInput>>>;
  appruved?: InputMaybe<BooleanFilterInput>;
  archived?: InputMaybe<BooleanFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  finnish?: InputMaybe<DateTimeFilterInput>;
  halukas?: InputMaybe<HalukaFiltersInput>;
  id?: InputMaybe<IdFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<WantFiltersInput>;
  monters?: InputMaybe<MonterFiltersInput>;
  not?: InputMaybe<WantFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<WantFiltersInput>>>;
  sheirut?: InputMaybe<SheirutFiltersInput>;
  starte?: InputMaybe<DateTimeFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type WantInput = {
  amountalready?: InputMaybe<Scalars['Float']['input']>;
  appruved?: InputMaybe<Scalars['Boolean']['input']>;
  archived?: InputMaybe<Scalars['Boolean']['input']>;
  finnish?: InputMaybe<Scalars['DateTime']['input']>;
  halukas?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  monters?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  sheirut?: InputMaybe<Scalars['ID']['input']>;
  starte?: InputMaybe<Scalars['DateTime']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
};

export type WantRelationResponseCollection = {
  __typename?: 'WantRelationResponseCollection';
  data: Array<WantEntity>;
};

export type WelcomTop = {
  __typename?: 'WelcomTop';
  clicked: Scalars['Boolean']['output'];
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  project?: Maybe<ProjectEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
};

export type WelcomTopEntity = {
  __typename?: 'WelcomTopEntity';
  attributes?: Maybe<WelcomTop>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type WelcomTopEntityResponse = {
  __typename?: 'WelcomTopEntityResponse';
  data?: Maybe<WelcomTopEntity>;
};

export type WelcomTopEntityResponseCollection = {
  __typename?: 'WelcomTopEntityResponseCollection';
  data: Array<WelcomTopEntity>;
  meta: ResponseCollectionMeta;
};

export type WelcomTopFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<WelcomTopFiltersInput>>>;
  clicked?: InputMaybe<BooleanFilterInput>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  not?: InputMaybe<WelcomTopFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<WelcomTopFiltersInput>>>;
  project?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
};

export type WelcomTopInput = {
  clicked?: InputMaybe<Scalars['Boolean']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
};

export type WelcomTopRelationResponseCollection = {
  __typename?: 'WelcomTopRelationResponseCollection';
  data: Array<WelcomTopEntity>;
};

export type Whatandwhy = {
  __typename?: 'Whatandwhy';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<WhatandwhyRelationResponseCollection>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  what: Scalars['Boolean']['output'];
  why: Scalars['String']['output'];
};

export type WhatandwhyEntity = {
  __typename?: 'WhatandwhyEntity';
  attributes?: Maybe<Whatandwhy>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type WhatandwhyEntityResponse = {
  __typename?: 'WhatandwhyEntityResponse';
  data?: Maybe<WhatandwhyEntity>;
};

export type WhatandwhyInput = {
  what?: InputMaybe<Scalars['Boolean']['input']>;
  why?: InputMaybe<Scalars['String']['input']>;
};

export type WhatandwhyRelationResponseCollection = {
  __typename?: 'WhatandwhyRelationResponseCollection';
  data: Array<WhatandwhyEntity>;
};

export type WorkWay = {
  __typename?: 'WorkWay';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  locale?: Maybe<Scalars['String']['output']>;
  localizations?: Maybe<WorkWayRelationResponseCollection>;
  missions?: Maybe<MissionRelationResponseCollection>;
  negopendmissions?: Maybe<NegopendmissionRelationResponseCollection>;
  open_missions?: Maybe<OpenMissionRelationResponseCollection>;
  pendms?: Maybe<PendmRelationResponseCollection>;
  projects?: Maybe<ProjectRelationResponseCollection>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users?: Maybe<UsersPermissionsUserRelationResponseCollection>;
  workWayName: Scalars['String']['output'];
};


export type WorkWayLocalizationsArgs = {
  filters?: InputMaybe<WorkWayFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type WorkWayMissionsArgs = {
  filters?: InputMaybe<MissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type WorkWayNegopendmissionsArgs = {
  filters?: InputMaybe<NegopendmissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type WorkWayOpen_MissionsArgs = {
  filters?: InputMaybe<OpenMissionFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type WorkWayPendmsArgs = {
  filters?: InputMaybe<PendmFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type WorkWayProjectsArgs = {
  filters?: InputMaybe<ProjectFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type WorkWayUsersArgs = {
  filters?: InputMaybe<UsersPermissionsUserFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type WorkWayEntity = {
  __typename?: 'WorkWayEntity';
  attributes?: Maybe<WorkWay>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type WorkWayEntityResponse = {
  __typename?: 'WorkWayEntityResponse';
  data?: Maybe<WorkWayEntity>;
};

export type WorkWayEntityResponseCollection = {
  __typename?: 'WorkWayEntityResponseCollection';
  data: Array<WorkWayEntity>;
  meta: ResponseCollectionMeta;
};

export type WorkWayFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<WorkWayFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  locale?: InputMaybe<StringFilterInput>;
  localizations?: InputMaybe<WorkWayFiltersInput>;
  missions?: InputMaybe<MissionFiltersInput>;
  negopendmissions?: InputMaybe<NegopendmissionFiltersInput>;
  not?: InputMaybe<WorkWayFiltersInput>;
  open_missions?: InputMaybe<OpenMissionFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<WorkWayFiltersInput>>>;
  pendms?: InputMaybe<PendmFiltersInput>;
  projects?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users?: InputMaybe<UsersPermissionsUserFiltersInput>;
  workWayName?: InputMaybe<StringFilterInput>;
};

export type WorkWayInput = {
  missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  negopendmissions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  open_missions?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  pendms?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  projects?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  users?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  workWayName?: InputMaybe<Scalars['String']['input']>;
};

export type WorkWayRelationResponseCollection = {
  __typename?: 'WorkWayRelationResponseCollection';
  data: Array<WorkWayEntity>;
};

export type Yat = {
  __typename?: 'Yat';
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  modes?: Maybe<ModeRelationResponseCollection>;
  name?: Maybe<Scalars['String']['output']>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  sps?: Maybe<SpRelationResponseCollection>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};


export type YatModesArgs = {
  filters?: InputMaybe<ModeFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type YatSpsArgs = {
  filters?: InputMaybe<SpFiltersInput>;
  pagination?: InputMaybe<PaginationArg>;
  publicationState?: InputMaybe<PublicationState>;
  sort?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};

export type YatEntity = {
  __typename?: 'YatEntity';
  attributes?: Maybe<Yat>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type YatEntityResponse = {
  __typename?: 'YatEntityResponse';
  data?: Maybe<YatEntity>;
};

export type YatEntityResponseCollection = {
  __typename?: 'YatEntityResponseCollection';
  data: Array<YatEntity>;
  meta: ResponseCollectionMeta;
};

export type YatFiltersInput = {
  and?: InputMaybe<Array<InputMaybe<YatFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  modes?: InputMaybe<ModeFiltersInput>;
  name?: InputMaybe<StringFilterInput>;
  not?: InputMaybe<YatFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<YatFiltersInput>>>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  sps?: InputMaybe<SpFiltersInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
};

export type YatInput = {
  modes?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  name?: InputMaybe<Scalars['String']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  sps?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type Zohar = {
  __typename?: 'Zohar';
  allSubmited?: Maybe<Scalars['Boolean']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  done?: Maybe<Scalars['Boolean']['output']>;
  mesimabetahalich?: Maybe<MesimabetahalichEntityResponse>;
  project?: Maybe<ProjectEntityResponse>;
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
  users_permissions_user?: Maybe<UsersPermissionsUserEntityResponse>;
  weekSt?: Maybe<Scalars['Date']['output']>;
};

export type ZoharEntity = {
  __typename?: 'ZoharEntity';
  attributes?: Maybe<Zohar>;
  id?: Maybe<Scalars['ID']['output']>;
};

export type ZoharEntityResponse = {
  __typename?: 'ZoharEntityResponse';
  data?: Maybe<ZoharEntity>;
};

export type ZoharEntityResponseCollection = {
  __typename?: 'ZoharEntityResponseCollection';
  data: Array<ZoharEntity>;
  meta: ResponseCollectionMeta;
};

export type ZoharFiltersInput = {
  allSubmited?: InputMaybe<BooleanFilterInput>;
  and?: InputMaybe<Array<InputMaybe<ZoharFiltersInput>>>;
  createdAt?: InputMaybe<DateTimeFilterInput>;
  done?: InputMaybe<BooleanFilterInput>;
  id?: InputMaybe<IdFilterInput>;
  mesimabetahalich?: InputMaybe<MesimabetahalichFiltersInput>;
  not?: InputMaybe<ZoharFiltersInput>;
  or?: InputMaybe<Array<InputMaybe<ZoharFiltersInput>>>;
  project?: InputMaybe<ProjectFiltersInput>;
  publishedAt?: InputMaybe<DateTimeFilterInput>;
  updatedAt?: InputMaybe<DateTimeFilterInput>;
  users_permissions_user?: InputMaybe<UsersPermissionsUserFiltersInput>;
  weekSt?: InputMaybe<DateFilterInput>;
};

export type ZoharInput = {
  allSubmited?: InputMaybe<Scalars['Boolean']['input']>;
  done?: InputMaybe<Scalars['Boolean']['input']>;
  mesimabetahalich?: InputMaybe<Scalars['ID']['input']>;
  project?: InputMaybe<Scalars['ID']['input']>;
  publishedAt?: InputMaybe<Scalars['DateTime']['input']>;
  users_permissions_user?: InputMaybe<Scalars['ID']['input']>;
  weekSt?: InputMaybe<Scalars['Date']['input']>;
};

export type ZoharRelationResponseCollection = {
  __typename?: 'ZoharRelationResponseCollection';
  data: Array<ZoharEntity>;
};
