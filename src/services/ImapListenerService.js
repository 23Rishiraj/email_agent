import { ImapFlow } from 'imapflow';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { Candidate } from '../models/Candidate.js';
import { replyQueue } from '../queues/replyQueue.js';

let pollingInterval = null;

// Traverse body structure to find text/plain parts
function findTextPart(structure) {
  let textPart = '1';
  if (!structure) return textPart;
  
  const flatParts = [];
  const traverse = (node, path) => {
    if (node.type === 'text/plain') {
      flatParts.push(path);
    }
    if (node.childNodes) {
      node.childNodes.forEach((child, i) => {
        traverse(child, path ? `${path}.${i + 1}` : `${i + 1}`);
      });
    }
  };
  
  traverse(structure, '');
  return flatParts.length > 0 ? flatParts[0] : '1';
}

export const ImapListenerService = {
  async checkInbox() {
    if (!env.GMAIL_USER || !env.GMAIL_APP_PASSWORD || env.GMAIL_APP_PASSWORD.includes('xxxx')) {
      logger.debug('IMAP listener skipped: Credentials not fully configured in environment.');
      return;
    }

    const client = new ImapFlow({
      host: 'imap.gmail.com',
      port: 993,
      secure: true,
      auth: {
        user: env.GMAIL_USER,
        pass: env.GMAIL_APP_PASSWORD
      },
      logger: false // Suppress verbose internal package logs
    });

    // Handle connection/socket errors asynchronously to prevent uncaught exceptions
    client.on('error', err => {
      logger.error('IMAP Client internal connection error:', err);
    });

    try {
      await client.connect();
      logger.debug('Connected to Gmail IMAP successfully.');

      let lock = await client.getMailboxLock('INBOX');
      try {
        // Search for unread emails
        let uids = await client.search({ seen: false });
        
        if (uids.length > 0) {
          logger.info(`Found ${uids.length} unread email(s) in Gmail inbox.`);
          
          for (let uid of uids) {
            let emailData = await client.fetchOne(uid, { envelope: true, bodyStructure: true });
            
            if (!emailData || !emailData.envelope || !emailData.envelope.from || emailData.envelope.from.length === 0) {
              continue;
            }

            const fromObj = emailData.envelope.from[0];
            const fromEmail = `${fromObj.address}@${fromObj.host}`.toLowerCase().trim();
            const subject = emailData.envelope.subject || '';

            logger.info(`Processing unread email from: ${fromEmail} (Subject: "${subject}")`);

            // Check if this sender is a candidate in our database
            const candidate = await Candidate.findOne({ email: fromEmail }).sort({ createdAt: -1 });

            if (candidate) {
              // Retrieve email body text securely
              const textPart = findTextPart(emailData.bodyStructure);
              let bodyText = '';
              try {
                let downloadStream = await client.download(uid, textPart);
                bodyText = downloadStream.content.toString('utf-8');
              } catch (downloadErr) {
                logger.error(`Error downloading email body for UID ${uid}:`, downloadErr);
                bodyText = 'Error retrieving message body.';
              }

              // Strip unnecessary quotes/spacing from plain text
              bodyText = bodyText.trim();

              logger.info(`Matched reply from candidate ${candidate.firstName} ${candidate.lastName} (${fromEmail}). Queueing reply...`);
              
              // Push to reply queue for AI processing
              await replyQueue.add('processReply', {
                candidateId: candidate._id,
                email: fromEmail,
                replyText: bodyText
              });
            } else {
              logger.debug(`Email from ${fromEmail} did not match any candidate. Skipping.`);
            }

            // Mark email as SEEN (read) so we don't process it again
            await client.messageFlagsAdd(uid, ['\\Seen']);
          }
        }
      } finally {
        lock.release();
      }

      await client.logout();
    } catch (err) {
      logger.error('IMAP check failed with error:', err);
    }
  },

  start() {
    if (!env.GMAIL_USER || !env.GMAIL_APP_PASSWORD || env.GMAIL_APP_PASSWORD.includes('xxxx')) {
      logger.warn('Gmail credentials not found. IMAP reply polling is disabled.');
      return;
    }

    logger.info(`Initializing Gmail IMAP polling service for account: ${env.GMAIL_USER}`);
    
    // Poll the inbox every 20 seconds
    pollingInterval = setInterval(async () => {
      await this.checkInbox();
    }, 20000);

    // Also run an immediate check on startup
    this.checkInbox();
  },

  stop() {
    if (pollingInterval) {
      clearInterval(pollingInterval);
      pollingInterval = null;
      logger.info('Gmail IMAP polling service stopped.');
    }
  }
};
