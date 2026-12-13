import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { firebaseAdmin } from '@/lib/firebaseAdmin';
import { cookies } from 'next/headers';
import nodemailer from 'nodemailer';
import { DOCUMENT_TYPES } from '@/utils/pricing';

const stripe = new Stripe(process.env.STRIPE_PRIVATE || '');
const transporter = nodemailer.createTransport({
    host: 'smtp.hostinger.com',
    port: 465,
    secure: true,
    auth: {
        user: process.env.EMAIL_ADMIN,
        pass: process.env.EMAIL_PASS
    }
});

const LEGALIZATION_LABELS: Record<string, string> = {
    none: "Aucune légalisation",
    mairie: "Mairie",
    chamberOfCommerce: "Chambre de commerce",
    foreignAffairs: "Ministère des Affaires étrangères",
    consulate: "Consulat et ambassade",
};

const DELIVERY_LABELS: Record<string, string> = {
    email: "Email",
    standard: "Livraison standard",
    priority: "Livraison prioritaire",
    international: "Livraison à l'étranger",
    dhl: "Livraison DHL",
};

export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const session_id = searchParams.get('session_id');

    if (!session_id) {
        return NextResponse.json({ error: 'Session ID missing' }, { status: 400 });
    }

    try {
        // Validate Stripe configuration
        if (!process.env.STRIPE_PRIVATE) {
          console.error('Stripe private key missing');
          return NextResponse.json({ error: 'Stripe configuration missing' }, { status: 500 });
        }
        const session = await stripe.checkout.sessions.retrieve(session_id);
        if (!session) {
          return NextResponse.json({ error: 'Session not found' }, { status: 404 });
        }
        if (session.payment_status !== 'paid') {
          return NextResponse.json({ error: 'Payment not confirmed' }, { status: 400 });
        }

        // Attempt to get cart data from Stripe session metadata
        let cartData: any = null;
        if (session.metadata?.cart) {
          cartData = JSON.parse(session.metadata.cart);
        }
        // Fallback to cookie if metadata is missing or parsing failed
        if (!cartData) {
          const cookieStore = await cookies();
          const cartCookie = cookieStore.get('cart')?.value;
          cartData = cartCookie ? JSON.parse(cartCookie) : null;
        }
        if (!cartData) {
          return NextResponse.json({ error: 'Cart data missing' }, { status: 400 });
        }

            // Get files from session metadata or handle separately? 
            // In the DB version, we looked at "cookies" or "Order" logic. 
            // Here, files are in Firebase temp folder. Path info is in cart cookie but maybe inconsistent if we rely only on cookie.
            // Using cartData from metadata (which we sent to Stripe) is safer if we included file paths there.
            // But we didn't include file paths in metadata in create-payment-session (we included limited fields).
            // We should try to get files from the Cookie OR just trust the user/upload flow.
            // Let's rely on the cookie "cart" for file paths if available, or just accept that "files" might be loose.

            const cookieStore = await cookies();
            const cartCookie = cookieStore.get('cart')?.value;
            const cartFromCookie = cartCookie ? JSON.parse(cartCookie) : [];

            // Récupérer les fichiers depuis tous les items du cookie, sinon fallback sur temp_sessions
            const cookieItem = cartFromCookie[0] || {};
            const filesFromCookieItems = Array.isArray(cookieItem.items)
              ? cookieItem.items.flatMap((it: any) => (Array.isArray(it.files) ? it.files : []))
              : [];
            let files: any[] = filesFromCookieItems.length > 0
              ? filesFromCookieItems
              : (cookieItem.files || []);

            const clientSessionId = session.metadata?.clientSessionId;
            if ((!files || files.length === 0) && clientSessionId) {
              const tempSessionSnap = await firebaseAdmin.database().ref(`temp_sessions/${clientSessionId}`).once('value');
              if (tempSessionSnap.exists() && Array.isArray(tempSessionSnap.val().files)) {
                files = tempSessionSnap.val().files;
              }
            }

            // Reconstruire la liste lisible des documents depuis metadata.items
            let parsedMetaItems: Array<{ documentType: string; documentName: string; numberOfPages: number }> = [];
            if (session.metadata?.items) {
              try {
                const compact = JSON.parse(session.metadata.items);
                if (Array.isArray(compact)) {
                  parsedMetaItems = compact.map((c: any) => {
                    const docCfg = DOCUMENT_TYPES.find((d) => d.id === c.t);
                    return {
                      documentType: c.t || 'autre',
                      documentName: docCfg?.name || c.t || 'Document',
                      numberOfPages: Number(c.p) || 1,
                    };
                  });
                }
              } catch (e) {
                console.error('Failed to parse metadata.items:', e);
              }
            }
            const documentSummary: string =
              cartData.documentSummary ||
              (parsedMetaItems.length > 0
                ? parsedMetaItems.map((it) => `${it.documentName} (${it.numberOfPages} p.)`).join(' + ')
                : '');

            let fileLinksHtml = "";
            const permanentFiles: Array<{ name: string; url: string; path: string }> = [];

            if (files && files.length > 0) {
                const bucket = firebaseAdmin.storage().bucket();
                const orderRef = session.id; // Use session ID as folder name
                const orderFolder = `order-files/${orderRef}`;

                for (const fileInfo of files) {
                    try {
                        if (!fileInfo.path) continue;
                        const tempFileRef = bucket.file(fileInfo.path);
                        const originalName = fileInfo.name || fileInfo.path.split('/').pop()?.split('_').slice(1).join('_') || 'file';
                        const permanentFileName = `${orderFolder}/${Date.now()}_${originalName}`;
                        const permanentFileRef = bucket.file(permanentFileName);

                        if (await tempFileRef.exists().then(r => r[0])) {
                            await tempFileRef.copy(permanentFileRef);
                            await tempFileRef.delete();
                            await permanentFileRef.makePublic();
                            const publicUrl = `https://storage.googleapis.com/${bucket.name}/${permanentFileName}`;
                            permanentFiles.push({ name: originalName, url: publicUrl, path: permanentFileName });
                            fileLinksHtml += `<li><a href="${publicUrl}">${originalName}</a></li>`;
                        }
                    } catch (err) {
                        console.error('File copy error', err);
                    }
                }
            }

            // Verify transporter configuration before sending emails
            try {
              await transporter.verify();
            } catch (verifyErr) {
              console.error('Email transporter verification failed:', verifyErr);
            }

            // Send email to Client
            const shortOrderId = String(Date.now()).slice(-10);
            const clientEmail = cartData.mailClient || session.customer_details?.email;
            const mailOptionsClient = {
              from: process.env.EMAIL_ADMIN,
              to: clientEmail,
              subject: `🎉 Confirmation de votre commande #${shortOrderId} - Traduction en Arabe`,
              html: `
                <div style="background:#f0f9ff;padding:20px;border-radius:8px;font-family:Arial,Helvetica,sans-serif;color:#333;">
                  <h1 style="color:#2563eb;">🎉 Merci pour votre commande #${shortOrderId} !</h1>
                  <p>✅ Votre paiement a été validé.</p>
                  <h2 style="color:#2563eb;">📦 Détails :</h2>
                  <ul>
                    ${documentSummary ? `<li>📑 Nature : ${documentSummary}</li>` : ''}
                    <li>📄 Pages : ${cartData.numberOfPages}</li>
                    <li>📂 Documents : ${cartData.numberOfDocuments}</li>
                    <li>🛠️ Type : ${LEGALIZATION_LABELS[cartData.legalization as string] || cartData.legalization || 'Standard'}</li>
                    <li>🚚 Livraison : ${DELIVERY_LABELS[cartData.deliveryMethod as string] || cartData.deliveryMethod}</li>
                    <li>💶 Total : ${cartData.totalPrice} €</li>
                  </ul>
                  <p>🔧 Nous allons traiter votre demande dans les plus brefs délais.</p>
                  <p>🔗 <a href="${process.env.NEXT_PUBLIC_SITE_URL}/confirmation?orderId=${session.id}" style="color:#2563eb; text-decoration:underline;">Voir votre commande #${shortOrderId}</a></p>
                </div>
              `,
            };
            try {
              await transporter.sendMail(mailOptionsClient);
            } catch (mailErr) {
              console.error('Failed to send client email:', mailErr);
            }

            // Send email to Admin
            const mailOptionsAdmin = {
              from: process.env.EMAIL_ADMIN,
              to: process.env.EMAIL_ADMIN,
              subject: `Nouvelle Commande (Payée) - ${cartData.mailClient}`,
              html: `
                <h1>Nouvelle Commande Reçue</h1>
                <p>Client: ${cartData.mailClient}</p>
                <p>Montant: ${cartData.totalPrice} €</p>
                <p>Session Stripe: ${session.id}</p>
                <h2>Détails:</h2>
                <ul>
                  ${documentSummary ? `<li>Nature: ${documentSummary}</li>` : ''}
                  <li>Pages: ${cartData.numberOfPages}</li>
                  <li>Documents: ${cartData.numberOfDocuments}</li>
                  <li>Commentaire: ${cartData.comment}</li>
                </ul>
                <h2>Fichiers:</h2>
                <ul>${fileLinksHtml || "Aucun fichier (ou erreur lien)"}</ul>
              `
            };
            try {
              await transporter.sendMail(mailOptionsAdmin);
            } catch (mailErr) {
              console.error('Failed to send admin email:', mailErr);
            }

            // Sauvegarder la commande dans Firebase Realtime Database
            try {
                const db = firebaseAdmin.database();
                const orderRef = db.ref(`orders/${session.id}`);
                const snapshot = await orderRef.once('value');
                
                if (!snapshot.exists() || snapshot.val().status !== 'paid') {
                    await orderRef.set({
                    id: session.id,
                    orderNumber: shortOrderId,
                    mailClient: clientEmail || 'Non renseigné',
                    documentType: cartData.documentType || 'autre',
                    documentSummary: documentSummary || '',
                    items: parsedMetaItems,
                    numberOfPages: cartData.numberOfPages || 0,
                    numberOfDocuments: cartData.numberOfDocuments || 0,
                    deliveryMethod: cartData.deliveryMethod || 'Non renseigné',
                    legalization: cartData.legalization || 'Standard',
                    urgency: cartData.urgency || 'standard',
                    totalPrice: cartData.totalPrice || 0,
                    status: 'paid',
                    createdAt: new Date().toISOString(),
                    comment: cartData.comment || '',
                    files: permanentFiles.length > 0
                      ? permanentFiles
                      : files.map((f: any) => ({
                          name: f.name,
                          url: f.url || '',
                          path: f.path || ''
                      })),
                    stripeSessionId: session.id
                    });
                }
            } catch (dbError) {
                console.error("Erreur lors de la sauvegarde de la commande en DB:", dbError);
                // On continue quand même car l'email a été envoyé
            }

            // Return orderId for client-side redirect (avoid CORS with fetch)
            const response = NextResponse.json({ success: true, orderId: session.id, orderNumber: shortOrderId });
            response.cookies.set('cart', JSON.stringify([]), { maxAge: 0 });
            return response;


    } catch (error: any) {
        console.error("Error:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
