// Shared by every model: clients see `id` instead of `_id`, and never see internal fields.
export const baseSchemaOptions = {
  timestamps: true,
  toJSON: {
    versionKey: false,
    transform(_doc, ret) {
      if (ret._id) {
        ret.id = ret._id.toString();
        delete ret._id;
      }
      delete ret.passwordHash;
      return ret;
    },
  },
};
