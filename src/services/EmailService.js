import CircuitBreaker from 'opossum';
import nodemailer from 'nodemailer';
import { logger } from '../utils/logger.js';
import { env } from '../config/env.js';
import { CandidateRepository } from '../repositories/CandidateRepository.js';

// Generic external email provider API call
async function sendEmailApiCall(to, subject, body) {
  logger.info(`Sending email to ${to}...`);

  if (to.endsWith('@example.com')) {
    logger.info(`[MOCK SMTP] Skipping real Gmail SMTP for dummy candidate (email ending in @example.com): ${to}. Simulating send...`);
    await new Promise(resolve => setTimeout(resolve, 300));
    logger.info(`[MOCK SMTP] Email successfully simulated for dummy candidate: ${to}`);
    return { success: true };
  }
  
  if (env.GMAIL_USER && env.GMAIL_APP_PASSWORD && !env.GMAIL_APP_PASSWORD.includes('xxxx')) {
    // Send email using real Gmail SMTP
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: env.GMAIL_USER,
        pass: env.GMAIL_APP_PASSWORD
      }
    });

    await transporter.sendMail({
      from: `"Acme Recruiter Agent" <${env.GMAIL_USER}>`,
      to: to,
      subject: subject,
      text: body
    });
  } else if (env.SENDGRID_API_KEY && !env.SENDGRID_API_KEY.includes('mock')) {
    // Example of how a real SendGrid integration would look
    const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${env.SENDGRID_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: to }] }],
        from: { email: "agent@acme.corp" },
        subject: subject,
        content: [{ type: "text/plain", value: body }]
      })
    });
    
    if (!res.ok) {
      throw new Error(`Email provider error: ${res.statusText}`);
    }
  } else {
    // Mock network delay and failure rate for local dev without an API key
    await new Promise(resolve => setTimeout(resolve, 500));
    if (Math.random() < 0.05) {
      throw new Error('External email provider returned 500 Internal Server Error');
    }
  }

  logger.info(`Email successfully sent to ${to}`);
  return { success: true };
}

// Circuit breaker options
const breakerOptions = {
  timeout: 20000, // Allow up to 20 seconds for real SMTP transmission under latency
  errorThresholdPercentage: 50, // When 50% of requests fail, trip the circuit
  resetTimeout: 30000 // After 30 seconds, try again
};

const emailBreaker = new CircuitBreaker(sendEmailApiCall, breakerOptions);

emailBreaker.fallback(() => {
  logger.warn('Email circuit breaker tripped. Using fallback or delaying...');
  throw new Error('Email service currently unavailable. Circuit breaker is open.');
});

export const EmailService = {
  async sendEmail(to, subject, body) {
    return emailBreaker.fire(to, subject, body);
  },

  async processEmailSendJob(jobData) {
    const { candidateId, email, subject, body } = jobData;
    logger.info(`Processing email send job for candidate ${candidateId}`);
    
    // Will throw if circuit breaker is open or external API fails
    // BullMQ will catch this and retry based on its backoff strategy
    await this.sendEmail(email, subject, body);

    if (candidateId) {
      await CandidateRepository.updateCandidate(candidateId, { status: 'EMAILED' });
      await CandidateRepository.logInteraction(candidateId, 'OUTBOUND_EMAIL', body, { subject });
      logger.info(`Updated candidate ${candidateId} status to EMAILED and logged interaction.`);
    }
  }
};
