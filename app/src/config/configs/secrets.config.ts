import * as Joi from 'joi';
import { registerAs } from '@nestjs/config';

export default registerAs('secrets', () => ({
  apiKey: process.env.APP_API_KEY,
}));

export const secretsValidationSchema = Joi.object({
  APP_API_KEY: Joi.string().min(32).required(),
});
