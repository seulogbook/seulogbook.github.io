package br.com.seulogbook.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import com.capacitorjs.plugins.pushnotifications.MessagingService;
import com.google.firebase.messaging.RemoteMessage;
import java.util.Map;

/**
 * Seu Logbook · avisos no celular.
 * O servidor manda os avisos só com dados (t = título, b = texto, u = endereço, g = grupo), no mesmo formato do site.
 * Aqui o app monta a notificação do Android com esses dados; tocar nela abre o endereço dentro do app.
 */
public class AvisoService extends MessagingService {

    static final String CANAL = "avisos";

    @Override
    public void onMessageReceived(@NonNull RemoteMessage msg) {
        super.onMessageReceived(msg);
        if (msg.getNotification() != null) return; // o Android já mostra as que vêm com "notification"
        Map<String, String> d = msg.getData();
        String titulo = d.get("t"), texto = d.get("b");
        if (titulo == null || titulo.isEmpty()) return;
        mostrar(this, titulo, texto == null ? "" : texto, d.get("u"), d.get("g"));
    }

    static void criarCanal(Context ctx) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm == null || nm.getNotificationChannel(CANAL) != null) return;
        NotificationChannel c = new NotificationChannel(CANAL, "Avisos e lembretes", NotificationManager.IMPORTANCE_HIGH);
        c.setDescription("Lembretes de refeição e treino, fim do descanso e mensagens da equipe");
        nm.createNotificationChannel(c);
    }

    static void mostrar(Context ctx, String titulo, String texto, String url, String grupo) {
        criarCanal(ctx);
        Intent abre = new Intent(ctx, MainActivity.class);
        abre.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (url != null && url.startsWith("https://")) {
            abre.setAction(Intent.ACTION_VIEW);
            abre.setData(Uri.parse(url));
        }
        int id = (grupo != null && !grupo.isEmpty()) ? grupo.hashCode() : (int) (System.currentTimeMillis() & 0x7fffffff);
        PendingIntent pi = PendingIntent.getActivity(ctx, id, abre, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder n = new NotificationCompat.Builder(ctx, CANAL)
            .setSmallIcon(R.drawable.ic_stat_icon)
            .setColor(0xFF06070A)
            .setContentTitle(titulo)
            .setContentText(texto)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(texto))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(pi);
        try {
            NotificationManagerCompat.from(ctx).notify(id, n.build());
        } catch (SecurityException e) {
            // sem permissão de notificação: não mostra
        }
    }
}
