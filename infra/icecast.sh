#!/bin/sh
# Gera o XML com as senhas do .env e inicia o Icecast sem privilégios
cat > /tmp/icecast.xml <<XML
<icecast>
  <limits><clients>500</clients><sources>4</sources></limits>
  <authentication>
    <source-password>$ICECAST_SOURCE_PASSWORD</source-password>
    <relay-password>$ICECAST_SOURCE_PASSWORD</relay-password>
    <admin-user>admin</admin-user>
    <admin-password>$ICECAST_ADMIN_PASSWORD</admin-password>
  </authentication>
  <hostname>$DOMINIO</hostname>
  <listen-socket><port>8000</port></listen-socket>
  <paths>
    <basedir>/usr/share/icecast2</basedir><logdir>/tmp</logdir>
    <webroot>/usr/share/icecast2/web</webroot>
    <adminroot>/usr/share/icecast2/admin</adminroot>
  </paths>
  <logging><errorlog>error.log</errorlog><loglevel>2</loglevel></logging>
  <security><chroot>0</chroot></security>
</icecast>
XML
exec su -s /bin/sh nobody -c "icecast2 -c /tmp/icecast.xml"
