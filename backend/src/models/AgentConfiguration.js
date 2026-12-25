import mongoose from 'mongoose';

const agentConfigurationSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      unique: true,
      index: true,
    },
    agentName: { type: String, required: true, trim: true, maxlength: 120 },
    welcomeMessage: {
      type: String,
      default: 'Hello! How can I assist you today based on our official documentation?',
      trim: true,
      maxlength: 600,
    },
    responseLanguage: { type: String, default: 'English', trim: true, maxlength: 60 },
    responseTone: {
      type: String,
      enum: ['professional and helpful', 'friendly and warm', 'concise and direct', 'formal and empathetic'],
      default: 'professional and helpful',
    },
    fallbackMessage: {
      type: String,
      default:
        'I could not find this information in our knowledge base. Please contact our support team for further assistance.',
      trim: true,
      maxlength: 500,
    },
    knowledgeBaseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'KnowledgeBase',
      default: null,
    },
  },
  {
    collection: 'AgentConfigurations',
    timestamps: true,
  }
);

export const AgentConfiguration = mongoose.model('AgentConfiguration', agentConfigurationSchema);
